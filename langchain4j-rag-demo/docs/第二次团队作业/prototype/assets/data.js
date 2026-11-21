window.ZY = window.ZY || {};
(function () {
  'use strict';

  const YEARS = [2024, 2023, 2022];
  const ALL_PROVINCES = ['北京', '天津', '河北', '山东', '河南', '四川', '江苏', '浙江', '广东', '湖北', '湖南', '安徽', '陕西', '黑龙江'];
  const SUBJECTS = ['物理类', '历史类'];

  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  // 2024 为基准值；2023、2022 按固定小幅波动推算，仅用于界面演示。
  function series(base, seed) {
    if (!base) return null;
    const [min, rank] = base;
    const out = [{ year: 2024, min, rank }];
    for (let i = 1; i < YEARS.length; i += 1) {
      const drop = 1 + ((seed + i * 7) % 5);
      const grow = 1 + ((seed + i * 13) % 70) / 1000;
      out.push({ year: YEARS[i], min: min - drop, rank: Math.max(1, Math.round(rank * grow)) });
    }
    return out;
  }

  // 演示数据：院校、分数、位次均为示例，用于展示界面结构与交互。
  const RAW = [
    {
      id: 'thu', name: '清华大学', city: '北京', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [688, 62], history: [668, 120],
      majors: [
        ['计算机科学与技术', '工学', '物理+化学', 695, 35],
        ['电子信息类', '工学', '物理+化学', 693, 48],
        ['自动化', '工学', '物理+化学', 691, 60],
        ['经济与金融', '经济学', '物理', 690, 74],
        ['马克思主义理论', '法学', '历史', null, null],
      ],
    },
    {
      id: 'pku', name: '北京大学', city: '北京', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [686, 95], history: [665, 150],
      majors: [
        ['数学与应用数学', '理学', '物理+化学', 692, 45],
        ['临床医学（八年制）', '医学', '物理+化学', 690, 58],
        ['法学', '法学', '不限', 688, 80],
        ['中国语言文学类', '文学', '不限', 685, 110],
        ['国际政治', '法学', '政治', 683, 140],
      ],
    },
    {
      id: 'fdu', name: '复旦大学', city: '上海', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [675, 830], history: [653, 480],
      majors: [
        ['临床医学（八年制）', '医学', '物理+化学', 687, 88],
        ['金融学', '经济学', '物理', 684, 130],
        ['软件工程', '工学', '物理+化学', 682, 170],
        ['新闻传播学类', '文学', '不限', 680, 210],
      ],
    },
    {
      id: 'sjtu', name: '上海交通大学', city: '上海', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [674, 760], history: [652, 520],
      majors: [
        ['电子信息类', '工学', '物理+化学', 686, 100],
        ['临床医学', '医学', '物理+化学', 683, 155],
        ['机械工程', '工学', '物理+化学', 681, 190],
        ['工商管理', '管理学', '物理', 679, 240],
      ],
    },
    {
      id: 'zju', name: '浙江大学', city: '杭州', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [672, 980], history: [655, 430],
      majors: [
        ['计算机科学与技术', '工学', '物理+化学', 683, 150],
        ['工科试验班', '工学', '物理+化学', 676, 380],
        ['临床医学', '医学', '物理+化学', 674, 450],
        ['经济学', '经济学', '物理', 670, 620],
      ],
    },
    {
      id: 'nju', name: '南京大学', city: '南京', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [665, 1620], history: [646, 760],
      majors: [
        ['人工智能', '工学', '物理+化学', 672, 700],
        ['物理学类', '理学', '物理+化学', 668, 980],
        ['汉语言文学', '文学', '不限', 660, 1500],
        ['天文学', '理学', '物理+化学', 658, 1780],
      ],
    },
    {
      id: 'whu', name: '武汉大学', city: '武汉', type: '综合', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [648, 3600], history: [635, 1150],
      majors: [
        ['计算机类', '工学', '物理+化学', 650, 3100],
        ['遥感科学与技术', '工学', '物理+化学', 645, 4200],
        ['法学', '法学', '不限', 640, 5600],
        ['新闻传播学类', '文学', '不限', 636, 7000],
      ],
    },
    {
      id: 'hust', name: '华中科技大学', city: '武汉', type: '理工', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [645, 4300], history: [628, 1700],
      majors: [
        ['机械设计制造及其自动化', '工学', '物理+化学', 647, 3900],
        ['光电信息科学与工程', '工学', '物理+化学', 644, 4500],
        ['临床医学', '医学', '物理+化学', 646, 4100],
        ['人工智能', '工学', '物理+化学', 643, 4900],
      ],
    },
    {
      id: 'hit', name: '哈尔滨工业大学', city: '哈尔滨', type: '理工', tags: ['985', '211', '双一流'],
      provinces: ALL_PROVINCES, physical: [638, 6000], history: null,
      majors: [
        ['计算机类', '工学', '物理+化学', 643, 4500],
        ['飞行器设计与工程', '工学', '物理+化学', 641, 5100],
        ['自动化类', '工学', '物理+化学', 638, 5700],
        ['材料科学与工程', '工学', '物理+化学', 632, 7300],
        ['社会学', '法学', '历史', null, null],
      ],
    },
    {
      id: 'bupt', name: '北京邮电大学', city: '北京', type: '理工', tags: ['211', '双一流'],
      provinces: ['北京', '天津', '河北', '山东', '河南', '四川', '江苏', '浙江', '广东', '湖北', '湖南', '安徽', '陕西'],
      physical: [641, 5200], history: [615, 2900],
      majors: [
        ['计算机类', '工学', '物理+化学', 648, 3800],
        ['通信工程', '工学', '物理+化学', 646, 4200],
        ['电子信息类', '工学', '物理+化学', 642, 4800],
        ['数字媒体技术', '工学', '物理+化学', 636, 6600],
      ],
    },
    {
      id: 'cufe', name: '中央财经大学', city: '北京', type: '财经', tags: ['211', '双一流'],
      provinces: ALL_PROVINCES, physical: [634, 7000], history: [630, 1600],
      majors: [
        ['金融学', '经济学', '物理', 648, 3600],
        ['会计学', '管理学', '物理', 645, 4200],
        ['经济学', '经济学', '物理', 638, 5900],
        ['法学', '法学', '不限', 634, 6900],
      ],
    },
    {
      id: 'scut', name: '华南理工大学', city: '广州', type: '理工', tags: ['985', '211', '双一流'],
      provinces: ['广东', '湖南', '湖北', '河南', '四川', '安徽', '江苏', '浙江', '山东', '河北', '北京', '陕西', '黑龙江'],
      physical: [632, 7600], history: [608, 3900],
      majors: [
        ['计算机类', '工学', '物理+化学', 640, 5600],
        ['建筑学', '工学', '物理', 638, 6200],
        ['机械类', '工学', '物理+化学', 633, 7800],
        ['材料类', '工学', '物理+化学', 626, 10200],
      ],
    },
    {
      id: 'cupl', name: '中国政法大学', city: '北京', type: '政法', tags: ['211', '双一流'],
      provinces: ALL_PROVINCES, physical: [630, 8200], history: [638, 1000],
      majors: [
        ['法学', '法学', '不限', 646, 4500],
        ['政治学与行政学', '法学', '政治', 630, 8800],
        ['英语', '文学', '不限', 626, 10100],
        ['社会学', '法学', '不限', 622, 11500],
      ],
    },
    {
      id: 'xidian', name: '西安电子科技大学', city: '西安', type: '理工', tags: ['211', '双一流'],
      provinces: ['陕西', '河北', '山东', '河南', '四川', '江苏', '浙江', '广东', '湖北', '湖南', '安徽', '北京', '天津'],
      physical: [628, 8900], history: [600, 4800],
      majors: [
        ['计算机科学与技术', '工学', '物理+化学', 638, 6300],
        ['通信工程', '工学', '物理+化学', 636, 6900],
        ['电子信息工程', '工学', '物理+化学', 633, 7900],
        ['自动化', '工学', '物理+化学', 628, 9400],
      ],
    },
    {
      id: 'suda', name: '苏州大学', city: '苏州', type: '综合', tags: ['211', '双一流'],
      provinces: ALL_PROVINCES, physical: [618, 12800], history: [605, 4200],
      majors: [
        ['计算机科学与技术', '工学', '物理+化学', 624, 11400],
        ['临床医学', '医学', '物理+化学', 628, 9600],
        ['法学', '法学', '不限', 620, 12400],
        ['材料科学与工程', '工学', '物理+化学', 616, 13800],
      ],
    },
    {
      id: 'zzu', name: '郑州大学', city: '郑州', type: '综合', tags: ['211', '双一流'],
      provinces: ['河南', '河北', '山东', '安徽', '湖北', '湖南', '四川', '江苏', '浙江', '广东', '陕西', '北京'],
      physical: [615, 16500], history: [598, 6100],
      majors: [
        ['临床医学', '医学', '物理+化学', 623, 11600],
        ['计算机科学与技术', '工学', '物理+化学', 619, 12800],
        ['法学', '法学', '不限', 615, 14200],
        ['材料科学与工程', '工学', '物理+化学', 612, 15400],
      ],
    },
    {
      id: 'szu', name: '深圳大学', city: '深圳', type: '综合', tags: ['省属重点'],
      provinces: ['广东', '湖南', '湖北', '河南', '四川', '安徽', '江苏', '浙江', '山东', '河北', '陕西', '北京', '天津'],
      physical: [612, 17800], history: [596, 6800],
      majors: [
        ['计算机科学与技术', '工学', '物理+化学', 625, 10800],
        ['电子信息工程', '工学', '物理+化学', 620, 12300],
        ['金融学', '经济学', '物理', 617, 13600],
        ['建筑学', '工学', '物理', 610, 16200],
      ],
    },
    {
      id: 'cnu', name: '首都师范大学', city: '北京', type: '师范', tags: ['双一流'],
      provinces: ['北京', '天津', '河北', '山东', '河南', '安徽'],
      physical: [605, 18500], history: [592, 7400],
      majors: [
        ['数学与应用数学', '理学', '物理', 610, 15600],
        ['汉语言文学', '文学', '不限', 606, 17600],
        ['教育学', '教育学', '不限', 600, 19500],
        ['小学教育', '教育学', '不限', 596, 21000],
      ],
    },
    {
      id: 'njupt', name: '南京邮电大学', city: '南京', type: '理工', tags: ['双一流'],
      provinces: ALL_PROVINCES, physical: [608, 19500], history: [588, 8200],
      majors: [
        ['计算机科学与技术', '工学', '物理+化学', 620, 12100],
        ['通信工程', '工学', '物理+化学', 618, 12700],
        ['电子科学与技术', '工学', '物理+化学', 612, 15300],
        ['自动化', '工学', '物理+化学', 606, 17800],
      ],
    },
    {
      id: 'hebut', name: '河北工业大学', city: '天津', type: '理工', tags: ['211', '双一流'],
      provinces: ['河北', '天津', '北京', '山东', '河南', '陕西', '江苏', '浙江', '安徽'],
      physical: [596, 24800], history: [585, 9600],
      majors: [
        ['电气工程及其自动化', '工学', '物理+化学', 606, 17900],
        ['机械设计制造及其自动化', '工学', '物理+化学', 598, 21100],
        ['材料成型及控制工程', '工学', '物理+化学', 590, 24200],
        ['土木工程', '工学', '物理+化学', 586, 26100],
      ],
    },
    {
      id: 'bfsu', name: '北京外国语大学', city: '北京', type: '语言', tags: ['211', '双一流'],
      provinces: ALL_PROVINCES, physical: [620, 13500], history: [640, 900],
      majors: [
        ['英语', '文学', '不限', 640, 5200],
        ['翻译', '文学', '不限', 636, 6200],
        ['外交学', '法学', '政治', 632, 7300],
        ['新闻学', '文学', '不限', 628, 8600],
      ],
    },
  ];

  const schools = RAW.map(item => ({
    id: item.id,
    name: item.name,
    city: item.city,
    region: item.city,
    type: item.type,
    tags: item.tags,
    nature: '公办',
    batch: '本科批',
    provinces: item.provinces,
    scores: {
      物理类: series(item.physical, hash(item.id + 'p')),
      历史类: series(item.history, hash(item.id + 'h')),
    },
    majors: item.majors.map(([name, group, req, min, rank]) => ({
      name,
      group,
      req,
      scores: series(min == null ? null : [min, rank], hash(item.id + name)),
    })),
  }));

  function yearScore(school, subject, year) {
    const list = school && school.scores ? school.scores[subject] : null;
    if (!list) return null;
    return list.find(item => item.year === Number(year)) || null;
  }

  function scoreText(value) {
    return value == null ? '暂无数据' : String(value);
  }

  function rankText(value) {
    return value == null ? '暂无数据' : Number(value).toLocaleString('zh-CN');
  }

  window.ZY.schools = schools;
  window.ZY.years = YEARS;
  window.ZY.subjects = SUBJECTS;
  window.ZY.provinces = ALL_PROVINCES;
  window.ZY.regions = Array.from(new Set(schools.map(school => school.region)));
  window.ZY.types = Array.from(new Set(schools.map(school => school.type)));
  window.ZY.hotIds = ['thu', 'pku', 'fdu', 'zju', 'whu', 'bupt'];
  window.ZY.schoolById = id => schools.find(school => school.id === id) || null;
  window.ZY.yearScore = yearScore;
  window.ZY.scoreText = scoreText;
  window.ZY.rankText = rankText;
})();
