import { parser } from '@lezer/cpp'

// Keep UTF-16 offsets and physical lines intact, including in unfinished input.
const protectedText = /"(?:\\(?:\r?\n|.)|[^"\\\n])*"?|'(?:\\(?:\r?\n|.)|[^'\\\n])*'?|\/\*(?:[^*]|\*(?!\/))*(?:\*\/|$)|\/\/(?:\\\r?\n|[^\n])*/g
const lexeme = /(?:u8|[LuU])?"(?:\\(?:\r?\n|.)|[^"\\\n])*"?|(?:[LuU])?'(?:\\(?:\r?\n|.)|[^'\\\n])*'?|(?:0[xX][\da-fA-F.]+(?:[pP][+-]?\d+)?|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)[uUlLfF]*|[a-zA-Z_\u0080-\uffff][\w\u0080-\uffff]*|<<=|>>=|->|\+\+|--|&&|\|\||<<|>>|[-+*/%&|^!=<>]=|\S/g
const quoted = /^(?:u8|[LuU])?"/
const character = /^(?:[LuU])?'/
const identifier = /^[a-zA-Z_\u0080-\uffff][\w\u0080-\uffff]*$/
const typeWord = /^(?:void|char|short|int|long|signed|unsigned|float|double|_Bool|bool|struct|union|enum|const|volatile|restrict|size_t|ptrdiff_t|FILE|u?int(?:8|16|32|64)_t)$/
const priority = new Map([
  ',', '= += -= *= /= %= &= |= ^= <<= >>=', '?', '||', '&&', '|', '^', '&',
  '== !=', '< > <= >=', '<< >>', '+ -', '* / %'
].flatMap((ops, i) => ops.split(' ').map(op => [op, i + 1])))

function tokens(source, from, to) {
  const result = []
  for (const m of source.slice(from, to).matchAll(lexeme)) {
    const start = from + m.index
    result.push({ value: m[0], from: start, to: start + m[0].length })
  }
  return result
}

// Lezer supplies statement and declaration boundaries. Re-group operators within
// expressions using C precedence: the C++ grammar can group *p=x as *(p=x),
// or (double)a/b as (double)(a/b). No evaluation or value propagation.
function expression(ts, types) {
  let i = 0
  const peek = () => ts[i]?.value
  const take = s => peek() === s && !!ts[i++]
  function parse(min, depth) {
    if (depth > 100 || i >= ts.length || /^[,;:)\]}]$/.test(peek())) return null
    const first = ts[i++], v = first.value
    const sub = p => parse(p, depth + 1)
    const make = (kind, token, args = []) => ({
      kind, at: token.from, op: token.value, from: first.from, to: ts[i - 1].to, args
    })
    function list(close) {
      const args = []
      while (i < ts.length && peek() !== close) {
        const arg = sub(2)
        if (!arg) break
        args.push(arg)
        if (!take(',')) break
      }
      take(close)
      return args
    }
    let left
    if (v === '(') {
      const start = i
      if (typeWord.test(peek()) || types.has(peek())) {
        while (i < ts.length && (identifier.test(peek()) || peek() === '*')) i++
        if (take(')')) {
          const type = ts.slice(start, i - 1).map(t => t.value).join(' ')
          const prev = ts[start - 2]?.value
          const term = prev === 'sizeof' || prev === '_Alignof' ? null : sub(14)
          left = { ...make(term ? 'cast' : 'type', first, term ? [term] : []), type }
        } else i = start
      }
      if (!left) {
        const inner = sub(1)
        take(')')
        left = make('group', first, inner ? [inner] : [])
      }
    } else if (v === '{') {
      left = make('list', first, list('}'))
    } else if (/^(?:\+\+|--|[+\-!*&~]|sizeof|_Alignof)$/.test(v)) {
      const arg = sub(14)
      left = make('prefix', first, arg ? [arg] : [])
    } else {
      if (quoted.test(v)) while (quoted.test(peek())) i++
      left = make('atom', first)
    }
    while (i < ts.length) {
      const op = ts[i], s = op.value
      if (take('(')) left = make('call', op, [left, ...list(')')])
      else if (take('[')) {
        const index = sub(1)
        take(']')
        left = make('index', op, index ? [left, index] : [left])
      } else if (take('++') || take('--')) left = make('postfix', op, [left])
      else if (take('.') || take('->')) {
        if (!ts[i]) break
        const field = ts[i++]
        left = { ...make('field', op, [left]), field: field.value }
      } else {
        const p = priority.get(s)
        if (!p || p < min) break
        i++
        if (s === '?') {
          const yes = sub(1)
          if (!yes || !take(':')) break
          const no = sub(3)
          if (!no) break
          left = make('choice', op, [left, yes, no])
        } else {
          const right = sub(p === 2 ? p : p + 1)
          if (!right) break
          left = make(p === 2 ? 'assign' : 'binary', op, [left, right])
        }
      }
    }
    return left
  }
  return parse(1, 0)
}

const comparison = { '==': 'bằng', '!=': 'khác', '<': 'nhỏ hơn', '<=': 'nhỏ hơn hoặc bằng', '>': 'lớn hơn', '>=': 'lớn hơn hoặc bằng' }
const math = { '+': 'cộng', '-': 'trừ', '*': 'nhân', '/': 'chia', '%': 'lấy phần dư', '<<': 'dịch trái', '>>': 'dịch phải', '&': 'AND từng bit', '|': 'OR từng bit', '^': 'XOR từng bit' }
const escapeNames = { n: 'xuống dòng', t: 'tab ngang', r: 'về đầu dòng', '0': 'ký tự kết thúc chuỗi (NUL)', '\\': 'một dấu gạch chéo ngược', '"': 'một dấu nháy kép', "'": 'một dấu nháy đơn', b: 'lùi một vị trí', a: 'tín hiệu chuông', f: 'sang trang', v: 'tab dọc' }
const headers = {
  'stdio.h': 'nhập xuất như printf và scanf', 'stdlib.h': 'cấp phát bộ nhớ và chuyển đổi số',
  'math.h': 'các hàm toán học như sqrt và pow', 'string.h': 'xử lý chuỗi và vùng nhớ',
  'ctype.h': 'phân loại và đổi chữ hoa, chữ thường', 'stdbool.h': 'các macro bool, true và false',
  'stdint.h': 'các kiểu số nguyên theo độ rộng', 'limits.h': 'giới hạn các kiểu số nguyên',
  'time.h': 'xử lý ngày giờ', 'assert.h': 'kiểm tra điều kiện bằng assert'
}

function children(node) {
  const result = []
  for (let c = node?.firstChild; c; c = c.nextSibling) if (!c.type.isError) result.push(c)
  return result
}

const clip = (s, max = 100) => s.length > max ? s.slice(0, max - 1) + '…' : s
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined
const bare = e => e?.kind === 'group' && e.args[0] ? bare(e.args[0]) : e

/** Plain Vietnamese notes, indexed by physical source line (zero based). */
export function teach(code, level = 2) {
  const normal = level >= 2, high = level >= 3
  const source = code.replace(protectedText, s => s[0] === '/' ? s.replace(/[^\r\n]/g, ' ') : s)
  const lines = source.split('\n'), notes = lines.map(() => []), starts = []
  const hasCode = lines.map(line => /\S/.test(line))
  let offset = 0
  for (const line of lines) {
    starts.push(offset)
    offset += line.length + 1
  }
  function row(pos) {
    let lo = 0, hi = starts.length
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1
      if (starts[mid] <= pos) lo = mid
      else hi = mid
    }
    return lo
  }
  function say(pos, text) {
    const i = row(pos)
    if (text && hasCode[i]) notes[i].push(text)
  }
  function part(from, to) {
    // Preserve repeated spaces inside string and character literals.
    let s = source.slice(from, Math.min(to, from + 220)).trim().replace(/\s*\r?\n\s*/g, ' ')
    if (!/["']/.test(s)) s = s.replace(/\s{2,}/g, ' ')
    return clip(s + (to - from > 220 ? '…' : ''))
  }
  const text = n => n ? part(n.from, n.to) : ''
  const lex = (from, to) => tokens(source, from, to)
  const types = new Set(), macros = new Set(), scopes = [new Map()], controls = []
  let fn = ''
  function lookup(name) {
    for (let i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i].has(name)) return scopes[i].get(name)
    }
  }
  function continuation(from, to, label) {
    const first = row(from), last = row(to - 1)
    for (let i = first + 1; i <= last; i++) {
      const line = lines[i].slice(0, to - starts[i]).trim()
      if (line && !notes[i].length) notes[i].push(`Tiếp ${label} từ dòng ${first + 1} với ${clip(line)}.`)
    }
  }

  function format(name, args, at) {
    const input = name.endsWith('scanf')
    const index = name === 'snprintf' ? 2 : name === 'printf' || name === 'scanf' ? 0 : 1
    const fmt = bare(args[index])
    const stream = index ? text(args[0]) : input ? 'đầu vào chuẩn' : 'đầu ra chuẩn'
    const action = input ? `Đọc từ ${stream}` : `Ghi vào ${stream}`
    say(at, `${name} — ${action} theo định dạng ${text(fmt) || 'cần cung cấp'}.`)
    if (!normal) return
    if (high) {
      if (input) say(at, `Kiểm tra kết quả ${name} để biết số mục gán thành công. EOF báo lỗi nhập trước chuyển đổi đầu tiên.`)
      else if (name === 'snprintf') say(at, `Giới hạn ${text(args[1])} byte tính cả dấu kết thúc. Giá trị trả về cho biết số ký tự cần ghi, chưa tính dấu kết thúc, hoặc âm nếu lỗi.`)
      else say(at, `${name} trả số ký tự đã ghi khi thành công, hoặc số âm khi lỗi.`)
    }
    if (!fmt || fmt.kind !== 'atom' || !quoted.test(fmt.op)) return
    const body = lex(fmt.from, fmt.to).map(t => t.value.replace(/^(?:u8|[LuU])?"|"$/g, '')).join('').split(/\\0(?![0-7])/)[0]
    const pattern = input ? /%(?:%|(\*)?(\d+)?()(hh|ll|[hljztL])?(\[\^?\]?[^\]]*\]|[diuoxXaAeEfFgGcspn]))/g
      : /%(?:%|([-+ #0]*)(\*|\d+)?(?:\.(\*|\d*))?(hh|ll|[hljztL])?([diuoxXaAeEfFgGcspn]))/g
    let arg = index + 1
    for (const match of body.matchAll(pattern)) {
      const [spec, flags = '', width, precision, length = '', c] = match
      if (spec === '%%') {
        say(fmt.from, `%% ${input ? 'khớp với' : 'in ra'} một dấu %, không dùng đối số.`)
        continue
      }
      const skip = input && flags === '*'
      const extra = []
      if (width === '*') extra.push(`độ rộng lấy từ ${text(args[arg++]) || 'đối số int còn thiếu'}`)
      else if (width) extra.push(`${input ? 'đọc tối đa' : 'rộng tối thiểu'} ${width} ký tự`)
      if (!input && precision != null) {
        const p = precision === '*' ? text(args[arg++]) || 'đối số int còn thiếu' : precision || '0'
        extra.push(/[fFeEaA]/.test(c) ? `${p} chữ số sau dấu thập phân` : c === 's' ? `tối đa ${p} byte` : /[gG]/.test(c) ? `độ chính xác ${p} chữ số có nghĩa` : `ít nhất ${p} chữ số`)
      }
      if (high && !input) {
        if (flags.includes('-')) extra.push('căn trái')
        else if (flags.includes('0')) extra.push('cờ 0 yêu cầu đệm bằng số 0')
        if (flags.includes('+')) extra.push('hiện cả dấu dương')
        if (flags.includes('#')) extra.push('dùng dạng thay thế, ví dụ 0x với số khác 0 ở hệ 16')
      }
      const target = skip ? null : args[arg++]
      const t = text(target) || 'thiếu đối số'
      const floating = /[aAeEfFgG]/.test(c), unsigned = /[uoxX]/.test(c)
      const intType = ({ hh: 'char', h: 'short', l: 'long', ll: 'long long', j: unsigned ? 'uintmax_t' : 'intmax_t', z: unsigned ? 'size_t' : 'kiểu có dấu tương ứng size_t', t: unsigned ? 'kiểu không dấu tương ứng ptrdiff_t' : 'ptrdiff_t' })[length] || 'int'
      let type = unsigned && !/[jzt]/.test(length) ? `unsigned ${intType}` : length === 'hh' && !unsigned ? 'signed char' : intType
      let meaning = ({ d: 'số nguyên thập phân', i: input ? 'số nguyên tự nhận cơ số' : 'số nguyên thập phân', u: 'số nguyên không dấu', o: 'số hệ 8', x: 'số hệ 16', X: 'số hệ 16', c: 'ký tự', s: 'chuỗi', p: 'địa chỉ', n: `số ký tự đã ${input ? 'đọc' : 'ghi'} đến đây` })[c]
      if (floating) {
        type = length === 'L' ? 'long double' : input && !length ? 'float' : 'double'
        meaning = input ? 'số thực' : /[aA]/.test(c) ? 'số thực hệ 16' : /[eE]/.test(c) ? 'số thực dạng khoa học' : /[gG]/.test(c) ? 'số thực dạng gọn' : 'số thực thập phân'
      } else if (c === 'p') type = 'void *'
      else if (c === 's' || c === 'c' || c[0] === '[') {
        type = length === 'l' ? 'wchar_t' : 'char'
        if (c[0] === '[') meaning = `dãy ký tự khớp ${c}`
        if (input && c === 'c') extra.push('không tự bỏ khoảng trắng hay thêm \\0')
        if (input && c === 's') extra.push('dừng trước khoảng trắng')
        if (input && c !== 'c' && !skip) extra.push(width ? 'chừa thêm một ô cho \\0' : 'nên giới hạn độ rộng để tránh tràn bộ đệm')
        if (!input) type = c === 'c' ? length === 'l' ? 'wint_t' : 'int' : `${type} *`
      }
      const write = input || c === 'n'
      if (!skip && (high || input)) extra.push(write ? `cần ${type} *` : `kiểu ${type}${/[h]/.test(length) ? ' trước thăng hạng số nguyên' : ''}`)
      const label = skip ? `đọc bỏ ${meaning}` : write ? `ghi ${meaning} qua ${t}` : `in ${t} dưới dạng ${meaning}`
      say(target?.from ?? fmt.from, `${clip(spec)} — ${label}${extra.length ? ' (' + extra.join(', ') + ')' : ''}.`)
      if (input && target?.kind === 'atom' && identifier.test(t)) {
        const info = lookup(t)
        if (info && !info.array && !info.pointer && info.scalar) say(target.from, `Đối số ${t} là biến số. Để ${name} ghi vào biến, hãy truyền địa chỉ &${t}.`)
      }
    }
  }

  function call(e, root) {
    const [callee, ...args] = e.args, name = text(callee), a = text(args[0]), b = text(args[1]), c = text(args[2])
    if (macros.has(name)) {
      say(e.from, `Dùng macro ${text(e)}. Bộ tiền xử lý thay thế macro theo định nghĩa của ${name}.`)
      return
    }
    if (/^(?:[fs]?scanf|[fs]?printf|snprintf)$/.test(name)) return format(name, args, e.from)
    if (name === fn) {
      say(e.from, `Đệ quy — ${fn} tự gọi với ${args.length ? 'đối số ' + clip(args.map(text).join(', ')) : 'danh sách đối số rỗng'}.`)
      if (normal) say(e.from, `Lời gọi hiện tại chờ ${text(e)} trả về. Cần một trường hợp dừng không gọi lại ${fn}.`)
      if (high) say(e.from, 'Mỗi lần gọi có tham số và biến tự động riêng. Đệ quy quá sâu có thể làm cạn ngăn xếp.')
      return
    }
    const info = {
      puts: [`In chuỗi ${a} rồi xuống dòng`, 'puts tự thêm ký tự xuống dòng'],
      putchar: [`In một ký tự từ ${a}`], getchar: ['Đọc một ký tự từ đầu vào chuẩn', 'Dùng int để phân biệt giá trị ký tự với EOF'],
      fgets: [`Đọc một dòng từ ${c} vào ${a}`, `Đọc tối đa (${b}) − 1 ký tự, giữ dấu xuống dòng nếu gặp và thêm \\0 khi thành công`],
      strlen: [`Đếm số byte trước \\0 trong ${a}`, 'Kết quả có kiểu size_t, có thể in bằng %zu'],
      strcpy: [`Sao chép chuỗi ${b} vào ${a}`, 'Đích phải đủ chỗ cho cả \\0 và không được chồng lên nguồn'],
      strcat: [`Nối chuỗi ${b} vào cuối ${a}`, 'Đích phải đủ chỗ cho cả hai chuỗi và \\0'],
      strcmp: [`So sánh hai chuỗi ${a} và ${b}`, 'Kết quả âm, bằng 0 hoặc dương khi chuỗi đầu đứng trước, bằng hoặc đứng sau chuỗi sau theo thứ tự byte'],
      strchr: [`Tìm lần xuất hiện đầu của ký tự ${b} trong ${a}`], strstr: [`Tìm chuỗi ${b} trong ${a}`],
      memcpy: [`Chép ${c} byte từ ${b} vào ${a}`, 'Hai vùng không được chồng lên nhau'],
      memset: [`Điền ${c} byte tại ${a} bằng giá trị ${b} đổi sang unsigned char`],
      malloc: [`Xin cấp ${a} byte chưa khởi tạo`, 'Kiểm tra NULL trước khi truy cập và dùng free khi hết cần'],
      calloc: [`Xin cấp ${a} phần tử, mỗi phần tử ${b} byte`, 'Nếu thành công, mọi bit trong vùng nhớ ban đầu bằng 0'],
      realloc: [`Thay đổi kích thước vùng ${a} thành ${b} byte`, 'Với kích thước dương, dùng con trỏ tạm để không mất vùng cũ nếu cấp phát thất bại'],
      free: [`Giải phóng vùng nhớ qua ${a}`, 'free(NULL) hợp lệ. Sau khi giải phóng, không truy cập lại vùng đó'],
      fopen: [`Mở tệp ${a} với chế độ ${b}`, 'Kết quả là con trỏ FILE hoặc NULL nếu mở thất bại'],
      fclose: [`Đóng luồng ${a}`], fgetc: [`Đọc một ký tự từ ${a}`, 'Kết quả kiểu int có thể là EOF'],
      fputc: [`Ghi ký tự ${a} vào ${b}`], fputs: [`Ghi chuỗi ${a} vào ${b} mà không tự xuống dòng`],
      fread: [`Đọc tối đa ${c} phần tử, mỗi phần tử ${b} byte, vào ${a}`, 'Kiểm tra số phần tử đọc được'],
      fwrite: [`Ghi tối đa ${c} phần tử từ ${a}, mỗi phần tử ${b} byte`, 'Kiểm tra số phần tử ghi được'],
      sqrt: [`Tính căn bậc hai của ${a}`, 'Trong miền số thực, đối số phải không âm'], pow: [`Tính ${a} lũy thừa ${b}`, 'Trong C, ^ là XOR theo bit'],
      abs: [`Lấy trị tuyệt đối số nguyên ${a}`], fabs: [`Lấy trị tuyệt đối số thực ${a}`],
      exit: [`Kết thúc chương trình với mã ${a}`], rand: ['Lấy số nguyên giả ngẫu nhiên từ 0 đến RAND_MAX'], srand: [`Đặt hạt giống ${a} cho rand`]
    }
    const item = own(info, name)
    if (item) {
      say(e.from, `${name} — ${item[0]}.`)
      if (normal && item[1]) say(e.from, item[1] + '.')
    } else if (root || normal) {
      say(e.from, `Gọi ${text(e)}${normal ? ` với ${args.length} đối số` : ''}.`)
      if (high && args.length) say(e.from, 'C truyền đối số theo giá trị. Bản sao của con trỏ vẫn trỏ tới cùng đối tượng.')
    }
  }

  function literal(e) {
    const s = e.op
    if (quoted.test(s) || character.test(s)) {
      if (high) say(e.at, character.test(s) ? `${text(e)} là hằng ký tự${s[0] === "'" ? ' kiểu int' : ''}.` : `${text(e)} là chuỗi, có thêm ký tự \\0 ở cuối. Các dấu trong chuỗi là dữ liệu.`)
      for (const m of source.slice(e.from, e.to).matchAll(/\\([0-7]{1,3}|x[\da-fA-F]+|.)/g)) {
        const label = own(escapeNames, m[1])
        if (label) say(e.from + m.index, `${m[0]} biểu diễn ${label}.`)
      }
    } else if (high) {
      if (/^0[xX]/.test(s)) say(e.at, `${s} dùng hệ 16.`)
      else if (/^0[0-7]+[uUlL]*$/.test(s)) say(e.at, `${s} có số 0 ở đầu nên dùng hệ 8.`)
      else if (/^(?:\d|\.\d)/.test(s) && /[.eE]/.test(s)) say(e.at, `${s} là hằng số thực kiểu ${/[fF]$/.test(s) ? 'float' : /[lL]$/.test(s) ? 'long double' : 'double'}.`)
      else if (s === 'NULL') say(e.at, 'NULL biểu thị con trỏ rỗng. Không được truy cập đối tượng qua con trỏ rỗng.')
    }
  }

  function binary(e, a, b) {
    const { op, at } = e
    if (own(comparison, op)) {
      say(at, `${op} kiểm tra ${a} có ${comparison[op]} ${b} không${high ? ', cho int 1 nếu đúng và 0 nếu sai' : ''}.`)
      if (high && own(comparison, e.args[0].op)) say(at, `Ở ${text(e)}, phép so sánh bên trái cho 0 hoặc 1 rồi mới so với ${b}. Muốn kiểm tra hai điều kiện, dùng &&.`)
    } else if (op === '&&' || op === '||') {
      say(at, `${op} là phép ${op === '&&' ? 'VÀ' : 'HOẶC'} logic. Nếu (${a}) ${op === '&&' ? 'bằng 0' : 'khác 0'} thì bỏ qua ${b}, kể cả tác dụng phụ.`)
      if (high) say(at, `Kết quả là 1 khi ${op === '&&' ? 'cả hai vế đều' : 'ít nhất một vế'} khác 0, còn lại là 0.`)
    } else if (op === ',') {
      say(at, `Dấu phẩy trong biểu thức hoàn tất ${a} trước rồi lấy kết quả của ${b}.`)
    } else {
      const ptr = s => lookup(s)?.pointer || lookup(s)?.array
      if ((op === '+' || op === '-') && ptr(a)) {
        say(at, op === '-' && ptr(b) ? `${a} − ${b} tính khoảng cách theo số phần tử trong cùng mảng.` : `${text(e)} dịch địa chỉ theo đơn vị phần tử, không tự đổi ${a}.`)
        if (high) say(at, 'Chỉ tính địa chỉ trong cùng mảng hoặc ngay sau phần tử cuối. Địa chỉ ngay sau mảng không dùng để đọc hay ghi.')
      } else {
        say(at, `${op} thực hiện phép ${math[op]} với hai toán hạng ${a} và ${b}.`)
        if (high) {
          const tighter = e.args.find(child => child.kind === 'binary' && priority.get(child.op) > priority.get(op))
          if (tighter) say(at, `${tighter.op} có độ ưu tiên cao hơn ${op}, nên ${text(tighter)} là một toán hạng của ${op}.`)
        }
        if (op === '/' && e.args.every(x => x.op === 'sizeof')) {
          const array = bare(e.args[0].args[0]), index = bare(e.args[1].args[0])
          if (array && index?.kind === 'index' && text(index.args[0]) === text(array)) {
            const info = lookup(text(array))
            if (info?.pointer || info?.param) say(at, `Ở đây sizeof ${text(array)} đo kích thước con trỏ, nên tỷ số này không cho biết độ dài mảng.`)
            else say(at, `Nếu ${text(array)} là mảng thực sự, kích thước toàn mảng chia cho kích thước một phần tử cho số phần tử ở chiều đầu.`)
            return
          }
        }
        if (op === '/') say(at, 'Nếu cả hai toán hạng là số nguyên, phép chia cắt phần lẻ về phía 0. Ví dụ 5 / 2 cho 2, còn 5.0 / 2 cho 2.5.')
        if (op === '%' && high) say(at, 'Phép % dùng số nguyên. Ví dụ 7 % 3 bằng 1 và -7 % 3 bằng -1.')
        if (high && (op === '/' || op === '%')) say(at, `Số chia ${b} phải khác 0.`)
        if (high && op === '^') say(at, 'XOR cho bit 1 khi hai bit khác nhau. Muốn tính lũy thừa có thể dùng pow.')
        if (high && (op === '<<' || op === '>>')) say(at, `Số vị trí dịch ${b} phải không âm và nhỏ hơn số bit của toán hạng trái sau thăng hạng.`)
      }
    }
  }

  function explain(e, root = false, depth = 0) {
    if (!e || depth > 120) return
    const { kind, op, at, args } = e
    const a = text(args[0]), b = text(args[1]), s = text(e)
    if (kind === 'call') call(e, root)
    else if (kind === 'assign') {
      if (root || normal) say(at, op === '=' ? `Gán giá trị của ${b} cho ${a}.` : `${op} thực hiện phép ${math[op.slice(0, -1)]} với ${a} và ${b}, rồi ghi lại vào ${a}.`)
      if (high) say(at, op === '=' ? `= thay đổi nơi lưu bên trái. Để so sánh bằng, dùng ==.` : `Vế trái ${a} chỉ được xác định một lần, kể cả khi có ++ hoặc --.`)
    } else if (op === '++' || op === '--') {
      const post = kind === 'postfix', plus = op === '++'
      if (normal || root) say(at, `${s} ${plus ? 'tăng' : 'giảm'} ${a} ${lookup(a)?.pointer ? 'một phần tử' : plus ? 'thêm 1' : 'đi 1'}${normal ? `. Dạng ${post ? 'hậu tố cho giá trị cũ' : 'tiền tố cho giá trị mới'}` : ''}.`)
      if (high && !lookup(a)?.pointer) say(at, `Ví dụ với số nguyên ban đầu là 3, biểu thức cho ${post ? 3 : plus ? 4 : 2} và biến trở thành ${plus ? 4 : 2}.`)
    } else if (kind === 'binary' && (high || root || normal && /^(?:[/%]|&&|\|\||,|[<>!=]=?|[+\-])$/.test(op))) {
      binary(e, a, b)
    } else if (kind === 'choice' && (normal || root)) {
      say(at, `Với ?:, nếu (${a}) đúng thì chọn ${b}, nếu sai thì chọn ${text(args[2])}.`)
      if (high) say(at, 'Chỉ nhánh được chọn mới được tính, kể cả khi nhánh kia chứa lời gọi hàm.')
    } else if (kind === 'prefix' && args.length) {
      if (op === 'sizeof' || op === '_Alignof') {
        if (normal || root) say(at, `${s} cho ${op === 'sizeof' ? 'kích thước' : 'yêu cầu căn chỉnh'} tính bằng byte, kiểu size_t.`)
        if (high && op === 'sizeof') say(at, 'sizeof không tính biểu thức toán hạng, trừ trường hợp kiểu mảng có độ dài biến đổi.')
        return
      }
      if (normal || root) {
        if (op === '&') say(at, `${s} lấy địa chỉ của ${a} để có một con trỏ.`)
        if (op === '*') {
          say(at, `${s} chỉ đối tượng mà ${a} trỏ tới. Cần con trỏ hợp lệ khi đọc hoặc ghi.`)
          if (high && args[0].kind === 'postfix') say(at, `${s} dùng địa chỉ cũ vì ${args[0].op} gắn với con trỏ. Muốn đổi giá trị được trỏ tới, viết (*${text(args[0].args[0])})${args[0].op}.`)
        }
        if (op === '!') say(at, `! đảo điều kiện. ${s} cho 1 nếu ${a} bằng 0, ngược lại cho 0.`)
        if (op === '~') say(at, `~ đảo từng bit của ${a} sau thăng hạng số nguyên.`)
        if (high && (op === '-' || op === '+')) say(at, `${op} một ngôi ${op === '-' ? 'lấy giá trị đối của' : 'giữ nguyên giá trị của'} ${a} sau thăng hạng.`)
      }
    } else if (kind === 'index' && (normal || root)) {
      say(at, `${s} chỉ phần tử có chỉ số ${b} trong ${a}. Chỉ số bắt đầu từ 0.`)
      if (high) say(at, `${s} tương đương *((${a}) + (${b})). C không tự kiểm tra giới hạn mảng.`)
    } else if (kind === 'field' && (normal || root)) {
      say(at, `${s} chọn trường ${e.field} ${op === '->' ? `qua con trỏ ${a}, tương đương (*${a}).${e.field}` : `của ${a} bằng dấu chấm`}.`)
    } else if (kind === 'cast' && (normal || root)) {
      say(at, `Ép ${a} sang kiểu ${e.type} để dùng trong biểu thức này.`)
      if (high && /^(?:int|long|short)$/.test(e.type)) say(at, 'Khi đổi số thực sang số nguyên, phần lẻ bị cắt về phía 0 và kết quả phải nằm trong miền biểu diễn.')
    } else if (kind === 'group' && high && a) say(at, `Dấu ngoặc nhóm ${a} thành một toán hạng.`)
    else if (kind === 'atom' && normal) literal(e)
    if (normal || kind !== 'atom') for (const child of args) explain(child, false, depth + 1)
  }

  // Conservative checks for conflicting scalar uses in simple unsequenced
  // operands. Do not infer aliases or compare across sequence points.
  function effects(e, depth = 0) {
    if (!e || depth > 80 || ['sizeof', '_Alignof'].includes(e.op)) return []
    if (e.kind === 'prefix' && e.op === '&' && bare(e.args[0])?.kind === 'atom') return []
    if ([',', '&&', '||', '?'].includes(e.op)) {
      for (const child of e.args) effects(child, depth + 1)
      return []
    }
    if (e.kind === 'atom') return identifier.test(e.op) ? [{ name: e.op }] : []
    if ((e.op === '++' || e.op === '--') && bare(e.args[0])?.kind === 'atom') return [{ name: bare(e.args[0]).op, write: true }]
    const seen = new Map()
    for (const child of e.args) {
      const uses = effects(child, depth + 1)
      for (const use of uses) {
        const prev = seen.get(use.name)
        if (prev && (use.write || prev.write)) {
          say(e.at, `Cảnh báo trong ${text(e)} — các lần truy cập ${use.name} không có thứ tự xác định với nhau và có thao tác ghi. Trong C17 đây là hành vi không xác định. Hãy tách thành các câu lệnh.`)
          return []
        }
        seen.set(use.name, use)
      }
    }
    if (high && e.kind === 'call' && e.args.length > 2 && [...seen.values()].some(u => u.write)) say(e.at, 'C17 không quy định thứ tự tính các đối số hàm. Không dựa vào thứ tự viết từ trái sang phải.')
    return e.kind === 'call' || e.kind === 'assign' ? [] : [...seen.values()]
  }

  function analyze(ts, mode = '') {
    const e = expression(ts, types)
    if (!e) return
    if (mode === 'statement' && !['assign', 'call'].includes(e.kind) && !['++', '--'].includes(e.op)) say(e.from, `Tính ${text(e)} rồi bỏ kết quả của biểu thức.`)
    if (normal && mode === 'condition' && bare(e).kind === 'assign') say(e.at, 'Điều kiện chứa phép gán. Nếu muốn so sánh bằng, dùng ==.')
    if (normal && ts.some(t => t.value === '++' || t.value === '--')) effects(e)
    explain(e, mode === 'statement')
    continuation(ts[0].from, ts.at(-1).to, 'biểu thức')
  }

  function directive(n) {
    const [key, arg] = children(n), name = text(arg), cmd = text(key).replace(/\s/g, '')
    if (cmd === '#include') {
      const help = own(headers, name.slice(1, -1))
      say(n.from, `Nạp tệp tiêu đề ${name}${normal && help ? ' để dùng ' + help : ''}.`)
      if (high) say(n.from, 'Bộ tiền xử lý chèn nội dung tệp tiêu đề trước khi biên dịch các câu lệnh C.')
    } else if (cmd === '#define' && arg) {
      macros.add(name)
      const replacement = n.getChild('PreprocArg')
      say(n.from, `Định nghĩa macro ${part(arg.from, replacement?.from ?? n.to)}${replacement ? ' với nội dung thay thế ' + text(replacement) : ''}.`)
      if (normal) say(n.from, 'Bộ tiền xử lý thay macro trước khi biên dịch. Macro không tạo biến lưu trong bộ nhớ.')
      if (high && n.getChild('(')) say(n.from, 'Nên đặt ngoặc quanh mỗi tham số. Nếu tham số xuất hiện nhiều lần, đối số có ++ có thể bị tính nhiều lần.')
    } else {
      if (cmd === '#undef') macros.delete(name)
      const help = { '#ifdef': 'Giữ phần sau nếu đã định nghĩa', '#ifndef': 'Giữ phần sau nếu chưa định nghĩa', '#if': 'Kiểm tra điều kiện biên dịch', '#elif': 'Thử điều kiện tiền xử lý tiếp theo', '#else': 'Chọn nhánh tiền xử lý còn lại', '#endif': 'Kết thúc nhóm điều kiện tiền xử lý', '#undef': 'Hủy định nghĩa macro' }
      say(n.from, `${own(help, cmd) || 'Chỉ thị tiền xử lý ' + cmd}${name ? ' ' + name : ''}.`)
    }
    continuation(n.from, n.to, 'chỉ thị tiền xử lý')
  }

  const declarator = c => /^(?:Identifier|FieldIdentifier|TypeIdentifier|\w+Declarator)$/.test(c.name)
  function shape(decl) {
    const chain = []
    let id = decl
    while (id && /Declarator$/.test(id.name)) {
      if (id.name !== 'ParenthesizedDeclarator') chain.unshift(id)
      id = children(id).find(declarator)
    }
    const dims = chain.filter(c => c.name === 'ArrayDeclarator').map(c => {
      const open = c.getChild('['), close = c.getChild(']')
      return open && close ? part(open.to, close.from) : ''
    })
    const pointer = chain[0]?.name === 'PointerDeclarator'
    const array = chain[0]?.name === 'ArrayDeclarator'
    const params = chain.find(c => c.name === 'FunctionDeclarator')?.getChild('ParameterList')
    return { id, name: text(id), dims, pointer, array, params, chain }
  }

  function fields(n, depth) {
    const list = n.getChild('FieldDeclarationList') || n.getChild('EnumeratorList')
    if (!list) return
    const name = part(n.from, list.from)
    const kind = n.name === 'UnionSpecifier' ? 'các trường dùng chung vùng nhớ' : n.name === 'EnumSpecifier' ? 'đặt tên cho các hằng số nguyên' : 'gom nhiều trường trong một đối tượng'
    say(n.from, `Định nghĩa ${name} để ${kind}.`)
    for (const c of children(list)) {
      if (c.name === 'FieldDeclaration') declaration(c, depth + 1)
      if (c.name === 'Enumerator') say(c.from, `Khai báo hằng liệt kê ${text(c)}.`)
      if (c.name === '}' && row(c.from) !== row(n.from)) say(c.from, `Kết thúc định nghĩa ${name}.`)
    }
  }

  function declaration(n, depth) {
    if (depth > 150) return
    const cs = children(n), param = n.name === 'ParameterDeclaration', field = n.name === 'FieldDeclaration'
    const type = cs.find(c => c.type.is('Type') || /^(?:TypeIdentifier|PrimitiveType|SizedTypeSpecifier)$/.test(c.name))
    if (!type) return
    const spec = /^(?:Struct|Union|Enum)Specifier$/.test(type.name)
    if (spec) fields(type, depth)
    const all = cs.slice(cs.indexOf(type) + 1).filter(declarator)
    const base = spec ? part(type.from, type.getChild('FieldDeclarationList')?.from ?? type.getChild('EnumeratorList')?.from ?? type.to) : text(type)
    const constType = cs.some(c => c.name === 'const'), storage = cs.some(c => c.name === 'static')
    const baseType = (constType ? 'const ' : '') + base
    for (const item of all) {
      const [decl, init] = item.name === 'InitDeclarator' ? children(item) : [item]
      if (!decl) continue
      const info = shape(decl), { id, name, pointer, array, dims, params, chain } = info
      if (!id) continue
      const at = id.from
      if (n.name === 'TypeDefinition') {
        types.add(name)
        say(at, `typedef đặt tên ${name} cho kiểu ${baseType}${pointer ? ' *' : ''}.`)
        continue
      }
      if (params && !pointer && !array) {
        say(at, `Khai báo hàm ${name}${text(params)} trả về ${baseType}${' *'.repeat(chain.length - 1)}.`)
        if (high) say(at, text(params) === '()' ? 'Trong khai báo C17, () chưa cho biết kiểu và số tham số. Dùng (void) để chỉ rõ không có tham số.' : 'Khai báo này giúp trình biên dịch kiểm tra lời gọi trước khi gặp thân hàm.')
        continue
      }
      if (!field) scopes.at(-1).set(name, info)
      const noun = param ? 'Tham số' : field ? 'Trường' : 'Khai báo'
      const head = pointer ? params ? `con trỏ hàm ${name}` : `con trỏ ${text(decl)}` : array ? `mảng ${text(decl)}` : `${name}`
      const suffix = init ? `, khởi tạo bằng ${text(init)}` : ''
      say(at, `${noun} ${head} ${pointer || array ? 'với kiểu cơ sở' : 'kiểu'} ${baseType}${suffix}.`)
      if (normal) {
        if (param && array) say(at, `Trong danh sách tham số, ${name} được điều chỉnh thành con trỏ đến phần tử đầu. Cần biết riêng số phần tử.`)
        else if (array) {
          const size = dims[0]
          if (dims.length > 1) say(at, `${name} có ${dims.length} chiều với kích thước ${dims.map(s => s || 'suy từ khởi tạo').join(' × ')}. Mỗi chiều đánh chỉ số từ 0.`)
          else if (size) say(at, `${name} có ${size} phần tử, chỉ số từ 0 đến ${/^[1-9]\d{0,7}$/.test(size) ? Number(size) - 1 : '(' + size + ') − 1'}.`)
          else if (init) say(at, `Kích thước ${name} được suy từ phần khởi tạo.`)
          if (init && quoted.test(text(init))) say(at, `Muốn dùng ${name} làm chuỗi C, cần đủ chỗ cho cả ký tự kết thúc \\0.`)
          if (init?.name === 'InitializerList') say(at, 'Các phần tử không được nêu trong danh sách được khởi tạo như đối tượng tĩnh, chẳng hạn 0 với số nguyên.')
        }
        if (pointer) say(at, params ? `Có thể gọi hàm qua ${name} khi con trỏ đã trỏ đến hàm phù hợp.` : `Dấu * trong khai báo cho biết ${name} có thể giữ địa chỉ. Dùng *${name} để truy cập đối tượng được trỏ tới.`)
        if (!init && !param && !field && !cs.some(c => c.name === 'extern')) {
          if (storage || scopes.length === 1) say(at, `Nếu không có khởi tạo tường minh ở định nghĩa, ${name} có thời gian lưu trữ tĩnh được khởi tạo mặc định, chẳng hạn 0 với số và con trỏ rỗng với con trỏ.`)
          else say(at, `${name} chưa được khởi tạo. Hãy ghi giá trị trước khi đọc.`)
        }
        if (constType) say(at, `const ở kiểu cơ sở ngăn sửa trực tiếp ${pointer ? 'đối tượng qua con trỏ ' + name : name}.`)
        if (storage && fn) say(at, `static giúp ${name} giữ giá trị giữa các lần gọi ${fn}.`)
        if (high) {
          const desc = { int: 'số nguyên có dấu', char: 'một đơn vị lưu trữ ký tự, kích thước 1 byte', float: 'số thực dấu phẩy động', double: 'số thực có độ chính xác ít nhất bằng float', 'unsigned int': 'số nguyên không dấu', unsigned: 'số nguyên không dấu', _Bool: 'giá trị 0 hoặc 1' }
          if (own(desc, base)) say(at, `Kiểu ${base} biểu diễn ${desc[base]}.`)
          if (init) say(at, `Dấu = ở khai báo đặt giá trị ban đầu cho ${name}.`)
          if (array && !param) say(at, `Với mảng có kích thước đầy đủ, sizeof ${name} / sizeof ${name}[0] cho số phần tử ở chiều đầu.`)
        }
      }
      if (init) analyze(lex(init.from, init.to))
    }
    if (all.length && !spec) continuation(n.from, n.to, param ? 'tham số' : 'khai báo')
  }

  function definition(n, depth) {
    const decl = children(n).find(c => /Declarator$/.test(c.name)), body = n.getChild('CompoundStatement')
    if (!decl) return
    const { name, id, params } = shape(decl)
    if (!id || !params) return
    const result = part(n.from, id.from).replace(/\b(?:static|inline|extern)\b/g, '').trim()
    const prev = fn
    fn = name
    scopes.push(new Map())
    say(n.from, `${name === 'main' ? 'main là điểm bắt đầu chương trình' : 'Định nghĩa hàm ' + name}${result === 'void' ? ', không trả giá trị' : `, trả về kiểu ${result}`}.`)
    const ps = children(params).filter(c => c.name === 'ParameterDeclaration' && text(c) !== 'void')
    if (normal) {
      if (!ps.length) say(params.from, `Hàm ${name} không nhận tham số.`)
      else say(params.from, `Hàm nhận ${ps.length} tham số theo giá trị. Mỗi lần gọi có bản sao tham số riêng.`)
      if (high && name === 'main') say(n.from, 'Khi main trả 0, chương trình báo kết thúc thành công cho môi trường gọi.')
      if (high && n.getChild('static')) say(n.from, `static giới hạn tên hàm ${name} trong đơn vị biên dịch này.`)
    }
    for (const p of ps) declaration(p, depth + 1)
    continuation(n.from, params.to, 'khai báo hàm ' + name)
    if (body) visit(body, depth + 1)
    scopes.pop()
    fn = prev
  }

  function forLoop(n, depth) {
    const open = n.getChild('('), close = n.getChild(')')
    if (!open || !close) return
    const parts = [[], [], []]
    let p = 0
    for (const t of lex(open.to, close.from)) {
      if (p < 2 && t.value === ';') p++
      else parts[p].push(t)
    }
    const [init, test, step] = parts
    const snippet = ts => ts.length ? part(ts[0].from, ts.at(-1).to) : ''
    say(n.from, `Vòng for ${test.length ? `lặp khi ${snippet(test)} khác 0` : 'bỏ trống điều kiện nên không tự dừng bằng phép kiểm tra'}.`)
    if (high) say(n.from, 'Thứ tự của for là khởi tạo, kiểm tra, chạy thân, cập nhật rồi quay về kiểm tra. Thân có thể không chạy lần nào.')
    scopes.push(new Map())
    const decl = n.getChild('Declaration')
    if (init.length) {
      say(init[0].from, `Thực hiện ${snippet(init)} một lần trước lượt kiểm tra đầu tiên.`)
      if (decl && decl.from < close.from) declaration(decl, depth + 1)
      else analyze(init)
    }
    if (test.length) {
      if (normal) say(test[0].from, `Kiểm tra ${snippet(test)} trước mỗi lượt, thoát khi bằng 0.`)
      analyze(test, 'condition')
    }
    if (step.length) {
      say(step[0].from, `Sau mỗi lượt bình thường hoặc khi gặp continue, thực hiện ${snippet(step)}.`)
      analyze(step)
    }
    continuation(n.from, close.to, 'phần đầu vòng for')
    controls.push('for')
    if (close.nextSibling) visit(close.nextSibling, depth + 1)
    controls.pop()
    scopes.pop()
  }

  function branch(n, depth) {
    const post = n.name === 'DoStatement', kind = text(n.firstChild)
    const cond = n.getChild(post ? 'ParenthesizedExpression' : 'ConditionClause')
    if (post) say(n.from, 'do cho chạy thân ít nhất một lần trước khi kiểm tra điều kiện.')
    function condition() {
      if (!cond) return
      const from = cond.getChild('(')?.to ?? cond.from, to = cond.getChild(')')?.from ?? cond.to
      const expr = part(from, to), at = post ? n.getChild('while')?.from ?? cond.from : n.from
      if (kind === 'switch') {
        say(at, `switch chọn nhánh case khớp với giá trị của ${expr}.`)
        if (normal) say(at, 'Biểu thức được tính một lần. Nếu không khớp case nào thì đến default nếu có.')
        if (high) say(at, 'Sau khi vào một nhánh, chương trình có thể chạy tiếp qua nhãn sau nếu không có lệnh chuyển điều khiển như break hoặc return.')
      } else {
        say(at, kind === 'if' ? `if chạy nhánh này khi ${expr} khác 0.` : `${post ? 'Sau thân do, lặp lại' : 'while kiểm tra trước mỗi lượt và lặp'} khi ${expr} khác 0.`)
        if (normal && kind === 'while') say(at, 'Nếu điều kiện sai ngay từ đầu, thân vòng lặp không chạy lần nào.')
        if (high && kind !== 'if') say(at, 'Kiểm tra xem biến nào làm điều kiện thay đổi hoặc lệnh nào giúp thoát khỏi vòng lặp.')
        if (high && kind === 'if') say(at, 'Trong C, điều kiện bằng 0 là sai. Nếu thiếu dấu ngoặc nhọn, if chỉ điều khiển một câu lệnh kế tiếp.')
      }
      analyze(lex(from, to), 'condition')
      continuation(at, cond.to, 'điều kiện ' + kind)
    }
    if (!post) condition()
    if (kind !== 'if') controls.push(kind)
    for (const child of children(n)) {
      if (child.name === 'else') say(child.from, `else chọn nhánh còn lại khi ${text(cond)} sai.`)
      if (/Statement$/.test(child.name)) visit(child, depth + 1)
    }
    if (kind !== 'if') controls.pop()
    if (post) condition()
  }

  function visit(n, depth) {
    if (depth > 150) return
    const at = n.from
    switch (n.name) {
      case 'Program': case 'CompoundStatement': {
        const block = n.name === 'CompoundStatement'
        if (block) scopes.push(new Map())
        const parent = n.parent?.name
        const context = parent === 'FunctionDefinition' ? 'hàm ' + fn : ({ ForStatement: 'vòng for', WhileStatement: 'vòng while', DoStatement: 'thân do', IfStatement: 'nhánh điều kiện', SwitchStatement: 'switch' })[parent] || 'khối lệnh'
        for (const c of children(n)) {
          if (c.name === '{' || c.name === '}') {
            const open = c.name === '{'
            if (!notes[row(c.from)].length || high) say(c.from, `${open ? 'Mở' : 'Đóng'} khối lệnh${context === 'khối lệnh' ? '' : ' của ' + context}.`)
          } else visit(c, depth + 1)
        }
        if (block) scopes.pop()
        break
      }
      case 'PreprocDirective': directive(n); break
      case 'FunctionDefinition': definition(n, depth); break
      case 'Declaration': case 'TypeDefinition': declaration(n, depth); break
      case 'StructSpecifier': case 'EnumSpecifier': case 'UnionSpecifier': fields(n, depth); break
      case 'ForStatement': forLoop(n, depth); break
      case 'WhileStatement': case 'DoStatement': case 'IfStatement': case 'SwitchStatement': branch(n, depth); break
      case 'CaseStatement': {
        const [key, value, ...rest] = children(n)
        if (key?.name === 'case') {
          say(at, `case ${text(value)} là điểm vào khi giá trị switch bằng ${text(value)}.`)
          if (value) analyze(lex(value.from, value.to))
        } else {
          say(at, 'default là điểm vào nếu không có case nào khớp.')
          if (value) rest.unshift(value)
        }
        for (const c of rest) visit(c, depth + 1)
        break
      }
      case 'BreakStatement':
        say(at, `break thoát khỏi ${controls.at(-1) || 'vòng lặp hoặc switch'} gần nhất.`)
        break
      case 'ContinueStatement': {
        const loop = controls.filter(s => s !== 'switch').at(-1)
        say(at, `continue bỏ phần còn lại của lượt này và ${loop === 'for' ? 'đến bước cập nhật của for' : 'quay về kiểm tra điều kiện vòng lặp'}.`)
        break
      }
      case 'GotoStatement': say(at, `goto chuyển đến nhãn ${text(n.lastChild)} trong cùng hàm.`); break
      case 'LabeledStatement':
        say(at, `${text(n.firstChild)} là nhãn đích cho goto.`)
        if (n.lastChild?.name.endsWith('Statement')) visit(n.lastChild, depth + 1)
        break
      case 'ReturnStatement': {
        const ts = lex(n.firstChild?.to ?? at + 6, n.to)
        if (ts.at(-1)?.value === ';') ts.pop()
        const value = ts.length ? part(ts[0].from, ts.at(-1).to) : ''
        say(at, `return kết thúc ${fn ? 'hàm ' + fn : 'lời gọi hiện tại'}${value ? ' và trả về ' + value : ' mà không trả giá trị'}.`)
        if (normal && fn === 'main' && value === '0') say(at, 'Mã 0 báo chương trình kết thúc thành công.')
        else if (high && value) say(at, 'Giá trị của biểu thức được chuyển về kiểu trả về của hàm.')
        analyze(ts)
        continuation(at, n.to, 'câu lệnh return')
        break
      }
      case 'ExpressionStatement': {
        const ts = lex(at, n.to)
        if (ts.at(-1)?.value === ';') ts.pop()
        if (ts.length) analyze(ts, 'statement')
        else if (text(n) === ';') say(at, 'Dấu ; đứng riêng tạo câu lệnh rỗng. Nếu là thân vòng lặp, câu lệnh sau nó nằm ngoài vòng lặp.')
        continuation(at, n.to, 'câu lệnh')
        break
      }
    }
  }
  if (source.trim()) visit(parser.parse(source).topNode, 0)
  return notes
}
