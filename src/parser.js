const chineseDigits = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 俩: 2, 三: 3, 四: 4,
  五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
}

export function parseChineseNumber(raw) {
  const text = raw.trim()
  if (!text) return null
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text)
  if (text === '半') return 0.5
  if (text === '半斤') return 0.5
  if (/^[一二两三四五六七八九]斤半$/.test(text)) return (chineseDigits[text[0]] ?? 0) + 0.5
  if (/^一?斤半$/.test(text)) return 1.5
  if (text.includes('点')) {
    const [left, right]= text.split('点')
    const whole = parseChineseNumber(left) ?? 0
    const decimal = [...right].map((char)=> chineseDigits[char] ?? '').join('')
    return decimal ? Number(`${whole}.${decimal}`) : whole
  }
  if (text === '十') return 10
  if (text.includes('十')) {
    const [left, right]= text.split('十')
    return (left ? chineseDigits[left] ?? 0 : 1) * 10 + (right ? chineseDigits[right] ?? 0 : 0)
  }
  if ([...text].every((char)=> char in chineseDigits)) {
    return Number([...text].map((char)=> chineseDigits[char]).join(''))
  }
  return null
}

export function normalizeText(input) {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/[✖✕×❌]\uFE0F?/g, '×')
    .replace(/(\d+)\.\s*(?=斤|公斤|个|块|根|对|片|条|包|盒|份)/g, '$1')
    .replace(/[，,、；;。！!？?\n+＋]/g, '¦')
    .replace(/[：:]/g, '：')
    .replace(/[ \t]+/g, ' ')
    .replace(/^\s*#接龙\s*/i, '')
    .replace(/\s*¦+\s*/g, '¦')
    .replace(/\s+/g, ' ')
    .trim()
}

const quantityPattern = '(\\d+(?:\\.\\d+)?|[零〇一二两俩三四五六七八九十]+|半|一?斤半|[一二两三四五六七八九]斤半)'
const unitPattern = '(公斤|斤|个|块|根|对|片|条|包|盒|份|元|一腿|腿|全部都要|全部|全收)'
const resolvedQuantityPattern = /^(全部都要|全都要|全部|全收)$/

function normalizeResolvedQuantityText(value) {
  return value === '全部都要' ? '全都要' : value
}

function findQuantities(text) {
  const specificationRanges = [...text.matchAll(/\d+(?:\.\d+)?两到\d+(?:\.\d+)?两一片/g)]
    .map((match)=> ({
      start: match.index ?? 0,
      end: (match.index ?? 0) + match[0].length,
    }))
  const special = [...text.matchAll(/([一二两三四五六七八九])斤半|一斤半|半斤/g)].map((match)=> ({
    start: match.index ?? 0,
    end: (match.index ?? 0) + match[0].length,
    quantity: parseChineseNumber(match[0]),
    quantityText: match[0],
    unit: '斤',
    fuzzy: false,
  }))
  const regex = new RegExp(`${quantityPattern}\\s*${unitPattern}`, 'g')
  const regular = [...text.matchAll(regex)].filter((match)=> {
    const start = match.index ?? 0
    const end = start + match[0].length
    return !special.some((item)=> start < item.end && end > item.start)
      && !specificationRanges.some((item)=> start < item.end && end > item.start)
  }).filter((match)=> {
    const prefix = text.slice(Math.max(0, (match.index ?? 0) - 4), match.index ?? 0)
    return !/(?:分|均分)(?:为)?$/.test(prefix)
  }).map((match)=> {
    const unit = match[2]=== '腿' ? '一腿' : match[2]
    const fuzzy = unit === '一腿'
    const resolvedText = resolvedQuantityPattern.test(unit)
    return {
      start: match.index ?? 0,
      end: (match.index ?? 0) + match[0].length,
      quantity: fuzzy ? null : parseChineseNumber(match[1]),
      quantityText: resolvedText ? normalizeResolvedQuantityText(unit) : `${match[1]}${match[2]}`,
      unit,
      fuzzy,
    }
  })
  const crossRegex = new RegExp(`(?:×|[xX*])\\s*(${quantityPattern})(?:\\s*${unitPattern})?`, 'g')
  const cross = [...text.matchAll(crossRegex)].map((match)=> {
    const rawNumber = match[1]
    const unit = match[3] ?? ''
    return {
      start: match.index ?? 0,
      end: (match.index ?? 0) + match[0].length,
      quantity: parseChineseNumber(rawNumber),
      quantityText: `${rawNumber}${unit}`,
      unit,
      fuzzy: false,
    }
  })
  return [...special, ...regular, ...cross]
    .filter((candidate, index, all)=> !all.some((other, otherIndex)=>
      otherIndex < index && candidate.start < other.end && candidate.end > other.start))
    .sort((a, b)=> a.start - b.start)
}

function processingOptionName(option) {
  return (typeof option === 'string' ? option : option.name).trim()
}

function extractProcessing(text, processingOptions) {
  const processing = []
  const rules = [
    [/不要大里脊/, '不要大里脊'], [/无切口/, '无切口'], [/保留完整/, '保留完整'],
    [/不要切/, '不要切'], [/去皮/, '去皮'], [/带皮/, '带皮'], [/烧皮/, '烧皮'],
    [/(?:肉丝|切丝)/, '切丝'], [/(?:肉片|切片)/, '切片'], [/(?:肉块|切块)/, '切块'],
    [/手切/, '手切'], [/(?:机器切|机切)/, '机器切'],
    [/(?:机器)?(?:绞)?4遍|机器四遍/, '绞4遍'],
    [/(?:机器)?(?:绞)?2遍|机器两遍/, '绞2遍'],
    [/(?:机器)?(?:绞)?1遍|机器一遍/, '绞1遍'],
    [/绞肉/, '绞肉'],
  ]
  for (const [pattern, label] of rules) if (pattern.test(text) && !processing.includes(label)) processing.push(label)
  if (/机器/.test(text) && processing.some((item)=> item.startsWith('绞')) && !processing.includes('机器切')) {
    processing.push('机器绞')
  }
  const dynamicNames = [...new Set(processingOptions
    .map(processingOptionName)
    .filter(Boolean))]
    .sort((a, b)=> b.length - a.length)
  for (const name of dynamicNames) {
    if (text.includes(name) && !processing.includes(name)) processing.push(name)
  }
  return processing
}

function extractRatio(text) {
  const match = text.match(/([一二两三四五六七八九\d])\s*(瘦|肥)\s*([一二两三四五六七八九\d])\s*(瘦|肥)/)
  if (!match) return /全瘦/.test(text) ? '全瘦' : ''
  const number = (value)=> String(parseChineseNumber(value) ?? value)
  return `${number(match[1])}${match[2]}${number(match[3])}${match[4]}`
}

function findOccurrences(text, products) {
  const candidates = products.flatMap((product)=>
    [product.name, ...(product.aliases ?? [])]
      .filter(Boolean)
      .map((alias)=> ({ alias, product })),
).sort((a, b)=> b.alias.length - a.alias.length)

  const occupied = []
  const found = []
  for (const candidate of candidates) {
    let from = 0
    while (from < text.length) {
      const start = text.indexOf(candidate.alias, from)
      if (start < 0) break
      const end = start + candidate.alias.length
      if (!occupied.some(([a, b])=> start < b && end > a)) {
        occupied.push([start, end])
        found.push({ start, end, ...candidate })
      }
      from = start + 1
    }
  }
  const sorted = found.sort((a, b)=> a.start - b.start)
  return sorted.filter((occurrence)=> {
    const chineseOpen = text.lastIndexOf('（', occurrence.start)
    const asciiOpen = text.lastIndexOf('(', occurrence.start)
    const open = Math.max(chineseOpen, asciiOpen)
    if (open < 0) return true
    const chineseClose = text.indexOf('）', open)
    const asciiClose = text.indexOf(')', open)
    const closeCandidates = [chineseClose, asciiClose].filter((index)=> index >= 0)
    const close = closeCandidates.length ? Math.min(...closeCandidates) : -1
    if (close < occurrence.end) return true
    const clauseStart = text.lastIndexOf('¦', occurrence.start) + 1
    return !sorted.some((candidate)=>
      candidate !== occurrence
      && candidate.product.name === occurrence.product.name
      && candidate.start >= clauseStart
      && candidate.start < open)
  })
}

function matchSavedCustomer(header, customers) {
  const normalizedHeader = header.replace(/\s+/g, ' ').trim()
  const candidates = customers.flatMap((customer)=> {
    const canonicalName = customer.name.trim()
    if (!canonicalName) return []
    return [
      canonicalName,
      customer.wechatName?.trim(),
      customer.wechat_name?.trim(),
    ]
      .filter((alias)=> Boolean(alias))
      .map((alias)=> ({ alias, canonicalName }))
  }).sort((a, b)=> b.alias.length - a.alias.length)

  return candidates.find(({ alias })=> {
    if (normalizedHeader === alias) return true
    if (!normalizedHeader.startsWith(alias)) return false
    const suffix = normalizedHeader.slice(alias.length)
    return !suffix || /^(?:\s|再加|追加|加单|地址|送到|配送到|送至|自提|来拿|取货)/.test(suffix)
  }) ?? null
}

function extractOrderNotes(text) {
  const notes = [
    text.match(/已付定金/)?.[0],
    text.match(/均分为?\s*\d+\s*份挂起来/)?.[0],
    text.match(/分\s*\d+\s*袋/)?.[0],
    text.match(/不要太肥/)?.[0],
    text.match(/不带管|不要管/)?.[0],
    text.match(/后筒骨/)?.[0],
    text.match(/切成\s*\d+(?:\.\d+)?两到\s*\d+(?:\.\d+)?两一片/)?.[0],
    text.match(/好看点/)?.[0],
  ].filter((value)=> Boolean(value))
  return [...new Set(notes)].join('；')
}

export function parseOrderText(
  sourceText,
  products,
  processingOptions = [],
  customers = [],
) {
  const text = normalizeText(sourceText)
  const occurrences = findOccurrences(text, products)
  const quantities = findQuantities(text)
  const assignedQuantityIndexes = new Set()
  const assignedQuantities = new Map()

  occurrences.forEach((occurrence, occurrenceIndex)=> {
    const previousEnd = occurrences[occurrenceIndex - 1]?.end ?? 0
    const nextStart = occurrences[occurrenceIndex + 1]?.start ?? text.length
    const directIndex = quantities.findIndex((quantity, index)=>
      !assignedQuantityIndexes.has(index)
      && quantity.start >= occurrence.end
      && quantity.end <= nextStart
      && !text.slice(occurrence.end,quantity.start).includes('¦'))
    let chosenIndex = directIndex
    if (chosenIndex < 0 || (chosenIndex >= 0 && nextStart < text.length && quantities[chosenIndex].end === nextStart)) {
      const preceding = quantities
        .map((quantity, index)=> ({ quantity, index }))
        .filter(({ quantity, index })=>
          !assignedQuantityIndexes.has(index)
          && quantity.start >= previousEnd
          && quantity.end <= occurrence.start
          && occurrence.start - quantity.end <= 4
          && !text.slice(quantity.end, occurrence.start).includes('¦'))
      chosenIndex = preceding[preceding.length-1]?.index ?? chosenIndex
    }
    if (chosenIndex >= 0) {
      assignedQuantityIndexes.add(chosenIndex)
      assignedQuantities.set(occurrenceIndex, quantities[chosenIndex])
    }
  })

  const firstProductStart = occurrences[0]?.start ?? -1
  let header = firstProductStart >= 0
    ? text.slice(0, firstProductStart).trim()
    : text.split(/[：\s]/, 1)[0]?.trim() ?? ''
  header = header.replace(/[¦\s]+$/, '')
  const phone = header.match(/1[3-9]\d{9}/)?.[0] ?? ''
  if (phone) header = header.replace(phone, '').trim()

  let address = ''
  const addressMatch = header.match(/(?:地址|送到|配送到|送至)[:：]?\s*([^¦]+)$/)
  if (addressMatch) {
    address = addressMatch[1].trim()
    header = header.slice(0, addressMatch.index).trim()
  }
  const timeMatch = text.match(/(?:(?:上午|下午|晚上)\s*\d{1,2}(?:[：:]\d{2}|点(?:半|\d{1,2}分)?)?|(?:\d{1,2}[：:]\d{2})|(?:\d{1,2}点(?:半|\d{1,2}分)?))/)
  const time = timeMatch?.[0]?.replace(/\s/g, '') ?? ''
  const pickup = /(?:自提|来拿|取货|\d{1,2}点(?:半)?取)/.test(text)
  const delivery = Boolean(address) || /(?:配送|送到|送至|下午送|上午送)/.test(text)

  let customerName = header.replace(/(?:再加|追加|加单).*$/, "")
    .replace(/[：:]$/, '')
    .replace(/(?:地址|送到|配送到|送至)[:：]?$/, '')
    .replace(/(?:再加|追加|加单)$/, '')
    .replace(/\s*(?:上午|下午|晚上)?\s*\d{1,2}(?::\d{2}|点(?:半|\d{1,2}分)?)?取$/, '')
    .trim()
  if (customerName.includes('：')) customerName = customerName.split('：', 1)[0].trim()
  customerName = customerName
    .replace(new RegExp(`\\s*${quantityPattern}\\s*${unitPattern}\\s*$`), '')
    .replace(/\s*(?:去皮|烧皮|带皮|不带管的?|不要管)\s*$/, '')
    .trim()
  customerName = customerName.replace(/[：¦ ]+$/, "")
  if (firstProductStart === 0 || products.some((product)=>
    [product.name, ...(product.aliases ?? [])].includes(customerName))) customerName = ''
  if (/^\d+(?:\.\d+)?(?:斤|个|块|根|对|片|条|包)/.test(customerName)) customerName = ''
  const savedCustomer = customerName ? matchSavedCustomer(header, customers) : null
  if (savedCustomer) customerName = savedCustomer.canonicalName

  const items = occurrences.map((occurrence, index)=> {
    const clauseStart = text.lastIndexOf('¦', occurrence.start) + 1
    const clauseEndIndex = text.indexOf('¦', occurrence.end)
    const clauseEnd = clauseEndIndex >= 0 ? clauseEndIndex : text.length
    const previousOccurrence = occurrences[index - 1]
    const nextOccurrence = occurrences[index + 1]
    const isFirstProductInClause = !previousOccurrence || previousOccurrence.start < clauseStart
    const nextStart = nextOccurrence && nextOccurrence.start < clauseEnd ? nextOccurrence.start : clauseEnd
    const prefix = isFirstProductInClause ? text.slice(clauseStart, occurrence.start) : ''
    let suffix = text.slice(occurrence.end, nextStart)
    if (nextStart === clauseEnd && clauseEnd < text.length) {
      const followingEndIndex = text.indexOf('¦', clauseEnd + 1)
      const followingEnd = followingEndIndex >= 0 ? followingEndIndex : text.length
      const followingClause = text.slice(clauseEnd + 1, followingEnd)
      const nextProductIsLater = !nextOccurrence || nextOccurrence.start >= followingEnd
      const modifierOnly = Boolean(
        extractRatio(followingClause)
        || extractProcessing(followingClause, processingOptions).length
        || extractOrderNotes(followingClause),
)
      if (nextProductIsLater && modifierOnly) suffix += `¦${followingClause}`
    }
    const directResolved = suffix.match(/^\s*(全部都要|全都要|全部|全收)/)
    const chosen = assignedQuantities.get(index) ?? (directResolved ? {
      start: occurrence.end,
      end: occurrence.end + directResolved[0].length,
      quantity: null,
      quantityText: normalizeResolvedQuantityText(directResolved[1]),
      unit: occurrence.product.unit,
      fuzzy: false,
    } : null)
    const context = `${prefix.slice(-24)}${occurrence.alias}${suffix.slice(0, 48)}`
    let processing = extractProcessing(context, processingOptions)
    if (occurrence.product.name === '肉丝') processing = processing.filter((item)=> item !== '切丝')
    if (occurrence.product.name === '肉片') processing = processing.filter((item)=> item !== '切片')
    if (occurrence.product.name === '肉肠') {
      if (/黑椒/.test(context) && !processing.includes('黑椒味')) processing.push('黑椒味')
      if (/(?:香辣|辣香肠)/.test(context) && !processing.includes('香辣味')) processing.push('香辣味')
      if (/原味/.test(context) && !processing.includes('原味')) processing.push('原味')
    }
    const ratio = extractRatio(context)
    const fuzzy = chosen?.fuzzy ?? false
    return {
      productId: occurrence.product.id,
      productName: occurrence.product.name,
      originalName: occurrence.alias,
      quantity: chosen?.quantity ?? null,
      quantityText: chosen?.quantityText ?? '',
      unit: chosen?.unit || occurrence.product.unit,
      processing,
      ratio,
      note: extractOrderNotes(context),
      recognitionStatus: !chosen || fuzzy ? 'quantity_pending' : 'accurate',
      confidence: !chosen || fuzzy ? 0.58 : occurrence.alias === occurrence.product.name ? 0.98 : 0.92,
    }
  })

  const unrecognized = []
  if (!items.length && text) {
    const remainder = customerName ? text.slice(customerName.length).replace(/^[：:\s¦]+/, '') : text
    unrecognized.push(remainder || text)
  }
  if (!customerName) unrecognized.push('未填写客户名')
  const pendingNames = items.filter((item)=> item.recognitionStatus !== 'accurate').map((item)=> item.productName)
  if (pendingNames.length) unrecognized.push(`数量待确认：${[...new Set(pendingNames)].join('、')}`)
  const unusedQuantities = quantities.filter((_quantity, index)=> !assignedQuantityIndexes.has(index))
  if (unusedQuantities.length) {
    unrecognized.push(`存在未匹配商品的数量：${unusedQuantities.map((quantity)=> quantity.quantityText).join('、')}`)
  }
  return {
    customerName,
    phone,
    fulfillmentType: pickup ? 'pickup' : delivery ? 'delivery' : 'unknown',
    address,
    pickupTime: pickup ? time : '',
    deliveryTime: delivery ? time : '',
    note: extractOrderNotes(text),
    appendCandidate: /(?:再加|追加|加单)/.test(text),
    items,
    unrecognized,
    sourceText,
  }
}
