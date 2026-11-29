'use strict';

// Each story ends with equal groups. The animation uses the same groups and
// group size that the two written equations describe.
function kitchenCase(mode, index) {
  const cases = mode === 'mul' ? [
    { title: '送走三盘以后', groups: 4, size: 6,
      story: '海绵宝宝做好了 7 盘蟹黄堡，每盘 6 个。章鱼哥端走了整整 3 盘。厨房里还剩多少个蟹黄堡？',
      ask: '厨房里还剩几盘？', first: [7, '−', 3, 4, '盘'],
      hint: '端走的是整盘。先看看还有几盘留在厨房里。' },
    { title: '每盘多放两个', groups: 3, size: 7,
      story: '派大星摆好 3 个盘子，每盘已经放了 5 个蟹黄堡。海绵宝宝又给每盘添了 2 个。现在桌上一共有多少个？',
      ask: '现在每盘有几个？', first: [5, '+', 2, 7, '个'],
      hint: '先看其中一盘，把原来的和新添的合起来。' },
    { title: '两桌合办派对', groups: 5, size: 4,
      story: '珊迪这桌有 3 位客人，派大星那桌有 2 位客人。每位客人都订了 1 盘，每盘 4 个蟹黄堡。厨房共要做几个？',
      ask: '两桌的客人一共订了几盘？', first: [3, '+', 2, 5, '盘'],
      hint: '每人订一盘，把两桌客人的盘数合起来。' },
    { title: '小盘换大盘', groups: 3, size: 8,
      story: '一只大盘能装下 2 小盘的量，每小盘有 4 个蟹黄堡。蟹老板要摆满 3 只大盘，一共需要几个？',
      ask: '一只大盘能装几个？', first: [4, '×', 2, 8, '个'],
      hint: '一只大盘里有两份，每份都是 4 个。' }
  ] : [
    { title: '先留出外卖', groups: 4, size: 6,
      intro: '海绵宝宝做好了 30 个蟹黄堡，先给外卖员留下 6 个。',
      ask: '还可以分几个蟹黄堡？', first: [30, '−', 6, 24, '个'],
      hint: '外卖员的那一份已经留好了，要从做好的总数里扣掉。' },
    { title: '两炉一起出餐', groups: 3, size: 8,
      intro: '第一炉烤好了 15 个蟹黄堡，第二炉又烤好了 9 个。两炉的蟹黄堡放在一起。',
      ask: '两炉合起来有几个？', first: [15, '+', 9, 24, '个'],
      hint: '两炉做的蟹黄堡都要分，先把它们合起来。' },
    { title: '整盒补给到了', groups: 4, size: 9,
      intro: '珊迪送来 6 盒蟹黄堡，每盒装了 6 个。海绵宝宝把这些盒子全部拆开。',
      ask: '拆开后一共有几个？', first: [6, '×', 6, 36, '个'],
      hint: '每盒的个数一样，先算 6 个 6 合起来是多少。' },
    mode === 'share'
      ? { title: '又来了两位朋友', groups: 4, size: 6,
          story: '海绵宝宝准备了 24 个蟹黄堡。本来有 2 位朋友来做客，后来又来了 2 位。所有朋友平均分，每人能分几个？',
          ask: '现在一共有几位朋友？', first: [2, '+', 2, 4, '位'],
          hint: '食物总数已经知道了，变化的是来做客的人数。' }
      : { title: '派对换了大盘', groups: 4, size: 6,
          story: '有 24 个蟹黄堡。原来的小盘每盘装 4 个，现在改用大盘，每盘比原来多装 2 个。全部装完需要几只大盘？',
          ask: '每只大盘能装几个？', first: [4, '+', 2, 6, '个'],
          hint: '食物总数已经知道了，变化的是每盘装的个数。' }
  ];
  const item = cases[index % cases.length];
  const { groups, size } = item;
  const total = groups * size;
  if (!item.story) {
    item.story = item.intro + (mode === 'share'
      ? '把可以分的蟹黄堡平均分给 ' + groups + ' 位朋友。每人能分到几个？'
      : '把可以分的蟹黄堡每 ' + size + ' 个装一盘。能装满几盘？');
  }
  item.last = mode === 'mul' ? [size, '×', groups, total, '个']
    : mode === 'share' ? [total, '÷', groups, size, '个'] : [total, '÷', size, groups, '盘'];
  item.lastAsk = mode === 'mul' ? '算出题目问的蟹黄堡个数。'
    : mode === 'share' ? '每位朋友分到几个？' : '可以装满几盘？';
  item.lastHint = mode === 'mul' ? '每盘一样多，把每盘的个数和盘数相乘。'
    : mode === 'share' ? '要找每人的个数，把可以分的总数除以实际人数。'
    : '要找盘数，把可以分的总数除以现在每盘的个数。';
  return item;
}
