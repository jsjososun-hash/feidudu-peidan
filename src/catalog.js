export const categorySeeds = ['肉类', '排骨与骨类', '猪脚', '猪头及副产品', '内脏']

// 新建订单商品选择器的权威清单。历史商品不会被删除，只会在迁移时停用。
export const productSeeds                = [
  { name: '标准五花肉', category: '肉类', unit: '斤', aliases: ['标准五花', '五花肉', '五花'], legacyNames: ['标准五花'] },
  { name: '精品五花肉', category: '肉类', unit: '斤', aliases: ['精品五花'], legacyNames: ['精品五花'] },
  { name: '下五花肉', category: '肉类', unit: '斤', aliases: ['下五花'] },
  { name: '前腿肉', category: '肉类', unit: '斤', aliases: ['前肉', '猪前腿肉'] },
  { name: '后腿肉', category: '肉类', unit: '斤', aliases: ['后肉', '腿肉'] },
  { name: '屁股肉', category: '肉类', unit: '斤', aliases: ['臀肉'] },
  { name: '瘦肉', category: '肉类', unit: '斤', aliases: ['整块瘦肉'] },
  { name: '肉丝', category: '肉类', unit: '斤', aliases: ['瘦肉丝'] },
  { name: '肉片', category: '肉类', unit: '斤', aliases: ['瘦肉片'] },
  { name: '肉沫', category: '肉类', unit: '斤', aliases: ['肉末'] },
  { name: '前腿肉沫', category: '肉类', unit: '斤', aliases: ['前肉沫', '前腿肉末', '前腿沫'] },
  { name: '后腿肉沫', category: '肉类', unit: '斤', aliases: ['后肉沫', '后腿肉末', '后腿沫'] },
  { name: '肥肉', category: '肉类', unit: '斤' },
  { name: '梅花肉', category: '肉类', unit: '斤' },
  { name: '梅花肉（纯瘦）', category: '肉类', unit: '斤', aliases: ['纯瘦梅花肉', '纯瘦梅花', '全瘦梅花肉', '瘦梅花肉', '瘦梅花'], legacyNames: ['纯瘦梅花肉'] },
  { name: '带皮带肥梅花肉', category: '肉类', unit: '斤', aliases: ['带皮梅花肉', '带肥梅花肉', '带肥梅花', '梅花带肥版'], legacyNames: ['带肥梅花肉'] },
  { name: '大里脊', category: '肉类', unit: '斤', aliases: ['大里脊肉'] },
  { name: '大里脊瘦肉', category: '肉类', unit: '斤' },
  { name: '小里脊', category: '肉类', unit: '斤', aliases: ['里脊肉', '小里脊肉'], legacyNames: ['里脊肉'] },
  { name: '猪颈肉', category: '肉类', unit: '斤', aliases: ['颈肉', '猪劲肉'] },
  { name: '带皮肥肉', category: '肉类', unit: '斤' },
  {
    name: '肉肠', category: '肉类', unit: '包',
    aliases: ['香肠', '黑椒肉肠', '黑椒香肠', '黑椒', '原味肉肠', '原味香肠', '原味', '香辣肉肠', '香辣香肠', '辣香肠'],
  },

  { name: '排骨', category: '排骨与骨类', unit: '斤', aliases: ['标准排骨', '排骨标准'] },
  { name: '肋排', category: '排骨与骨类', unit: '斤', aliases: ['精排', '猪肋排', '精品猪肋排'], legacyNames: ['精排'] },
  { name: '筒骨', category: '排骨与骨类', unit: '个', aliases: ['后筒骨', '长筒骨'] },
  { name: '尾骨', category: '排骨与骨类', unit: '斤', aliases: ['猪尾骨'] },
  { name: '扇骨', category: '排骨与骨类', unit: '个', aliases: ['猪扇骨', '扇子骨', '冰鲜扇子骨'] },
  { name: '脖子骨', category: '排骨与骨类', unit: '斤', aliases: ['猪脖子骨'] },
  { name: '梅花排骨', category: '排骨与骨类', unit: '斤', aliases: ['梅花骨'] },
  { name: '上排骨', category: '排骨与骨类', unit: '斤', aliases: ['上排'] },
  { name: '三叉骨', category: '排骨与骨类', unit: '个', aliases: ['猪三叉骨'] },

  { name: '猪脚', category: '猪脚', unit: '个', aliases: ['猪蹄'] },
  { name: '冰鲜猪脚', category: '猪脚', unit: '个', aliases: ['冰鲜猪蹄'] },
  { name: '猪脚（前脚）', category: '猪脚', unit: '个', aliases: ['前脚', '猪前脚', '猪前蹄'], legacyNames: ['猪前脚'] },
  { name: '猪脚（后脚）', category: '猪脚', unit: '个', aliases: ['后脚', '猪后脚', '猪后蹄'], legacyNames: ['猪后脚'] },

  { name: '猪头骨', category: '猪头及副产品', unit: '个', aliases: ['头骨'], legacyNames: ['头骨'] },
  { name: '猪头皮', category: '猪头及副产品', unit: '个', aliases: ['头皮不带下巴'], legacyNames: ['猪头皮（不带下巴）'] },
  { name: '猪耳朵', category: '猪头及副产品', unit: '个', aliases: ['猪耳', '耳朵'] },
  { name: '猪舌头', category: '猪头及副产品', unit: '个', aliases: ['猪舌', '舌头'], legacyNames: ['猪舌'] },
  { name: '猪尾巴', category: '猪头及副产品', unit: '个', aliases: ['猪尾', '尾巴'] },
  { name: '罗汉肉', category: '猪头及副产品', unit: '斤', aliases: ['罗汗肉', '罗汉', '罗汗'] },

  { name: '大肠', category: '内脏', unit: '斤', aliases: ['猪大肠'] },
  { name: '小肠', category: '内脏', unit: '斤', aliases: ['猪小肠'] },
  { name: '花肠', category: '内脏', unit: '个' },
  { name: '猪心', category: '内脏', unit: '个' },
  { name: '猪肚', category: '内脏', unit: '个', aliases: ['肚子'] },
  { name: '猪肝', category: '内脏', unit: '斤' },
  { name: '猪腰', category: '内脏', unit: '个', aliases: ['猪腰子', '腰子'] },
  { name: '猪脑', category: '内脏', unit: '个', aliases: ['猪脑花', '脑花'] },
]

export const processingSeeds = [
  '不加工', '去皮', '带皮', '烧皮', '切丝', '切片', '切块', '手切', '机器切',
  '绞肉', '绞1遍', '绞2遍', '绞4遍', '不要切', '保留完整', '无切口', '不要大里脊',
  '原味', '黑椒味', '香辣味',
]

export const authoritativeProductNames = productSeeds.map((product) => product.name)
