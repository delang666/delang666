window.ADMIN_DATA = (function () {
  'use strict';

  const ZY = window.ZY || {};
  const schools = ZY.schools || [];

  const sourceByProvince = {
    河北: '河北省教育考试院',
    山东: '山东省教育招生考试院',
    河南: '河南省教育考试院',
    江苏: '江苏省教育考试院',
    四川: '四川省教育考试院',
  };

  const sources = [
    { id: 's-01', name: '河北省教育考试院', domain: 'hebeea.edu.cn', url: 'https://www.hebeea.edu.cn/', checked: '2026-11-20 09:40', verified: true, scope: '本科批投档线、一分一段表' },
    { id: 's-02', name: '山东省教育招生考试院', domain: 'sdzk.cn', url: 'https://www.sdzk.cn/', checked: '2026-11-19 15:10', verified: true, scope: '普通类常规批投档情况' },
    { id: 's-03', name: '河南省教育考试院', domain: 'haeea.cn', url: 'https://www.haeea.cn/', checked: '2026-11-18 10:25', verified: true, scope: '本科一批投档情况' },
    { id: 's-04', name: '江苏省教育考试院', domain: 'jseea.cn', url: 'https://www.jseea.cn/', checked: '2026-11-12 14:05', verified: false, scope: '普通类本科批次投档线' },
    { id: 's-05', name: '广东省教育考试院', domain: 'eea.gd.gov.cn', url: 'https://eea.gd.gov.cn/', checked: '2026-11-20 16:48', verified: true, scope: '本科批投档线' },
  ];

  const combos = [
    ['thu', 2024, '河北', '物理类', '2026-11-20 14:10', true],
    ['thu', 2024, '山东', '物理类', '2026-11-20 11:32', true],
    ['pku', 2024, '河北', '物理类', '2026-11-20 09:15', true],
    ['pku', 2023, '河北', '历史类', '2026-11-19 17:44', true],
    ['fdu', 2024, '河北', '物理类', '2026-11-19 16:20', true],
    ['zju', 2024, '河北', '物理类', '2026-11-19 15:05', true],
    ['nju', 2024, '江苏', '物理类', '2026-11-19 11:48', true],
    ['whu', 2024, '河北', '物理类', '2026-11-18 16:36', true],
    ['whu', 2023, '河南', '物理类', '2026-11-18 10:12', true],
    ['hust', 2024, '河南', '物理类', '2026-11-17 18:02', true],
    ['xidian', 2024, '河北', '物理类', '2026-11-17 14:26', true],
    ['xidian', 2023, '河北', '物理类', '2026-11-16 09:50', true],
    ['suda', 2024, '江苏', '物理类', '2026-11-15 16:14', true],
    ['bupt', 2024, '山东', '物理类', '2026-11-14 11:38', true],
    ['cufe', 2024, '河北', '物理类', '2026-11-20 18:30', false],
    ['cupl', 2024, '河北', '历史类', '2026-11-13 15:22', true],
    ['cnu', 2024, '河北', '物理类', '2026-11-12 10:05', true],
    ['njupt', 2022, '江苏', '物理类', '2026-11-10 09:18', true],
  ];

  const caches = combos.map(([id, year, province, subject, updated, verified], index) => {
    const school = ZY.schoolById ? ZY.schoolById(id) : schools.find(item => item.id === id);
    if (!school) return null;
    const ref = ZY.yearScore ? ZY.yearScore(school, subject, year) : null;
    if (!ref) return null;
    const majors = school.majors.filter(major => major.scores);
    return {
      id: `cache-${String(index + 1).padStart(3, '0')}`,
      key: `zy:score:${id}:${province}:${year}:${subject}`,
      schoolId: id,
      school: school.name,
      city: school.city,
      year,
      province,
      subject,
      records: majors.length,
      min: ref.min,
      rank: ref.rank,
      updated,
      status: verified ? '有效' : '待核验',
      source: sourceByProvince[province] || '省级教育考试院',
      completeness: verified ? 100 : 92,
      createdAt: `${year}-07-02 03:00`,
      checkedAt: verified ? updated : '2026-11-08 17:30',
      majors: majors.map((major) => {
        const score = major.scores.find(item => item.year === year);
        return { name: major.name, batch: school.batch, min: score ? score.min : null, rank: score ? score.rank : null };
      }),
    };
  }).filter(Boolean);

  const docs = [
    { id: 'doc-01', name: '2024年河北省本科批投档数据说明.pdf', source: '河北省教育考试院', version: 'v2.1', size: '2.4 MB', enabled: true, index: '已索引', updated: '2026-11-19 14:32', pages: 48 },
    { id: 'doc-02', name: '普通高校本科专业目录（2024年）.pdf', source: '教育部', version: 'v1.4', size: '5.8 MB', enabled: true, index: '已索引', updated: '2026-11-18 10:05', pages: 216 },
    { id: 'doc-03', name: '新高考选科要求对照表（2025版）.pdf', source: '河北省教育考试院', version: 'v3.0', size: '1.2 MB', enabled: true, index: '失败', updated: '2026-11-20 09:41', pages: 32 },
    { id: 'doc-04', name: '强基计划招生简章汇编.pdf', source: '各院校本科招生网', version: 'v1.0', size: '8.6 MB', enabled: false, index: '已索引', updated: '2026-11-12 16:20', pages: 174 },
    { id: 'doc-05', name: '志愿填报常见问题（家长版）.pdf', source: '知愿内容组', version: 'v0.9', size: '640 KB', enabled: true, index: '已索引', updated: '2026-11-15 11:08', pages: 24 },
    { id: 'doc-06', name: '2023年山东省普通类常规批投档线.pdf', source: '山东省教育招生考试院', version: 'v1.2', size: '3.1 MB', enabled: true, index: '已索引', updated: '2026-11-10 09:30', pages: 86 },
    { id: 'doc-07', name: '2024年河南省本科一批投档情况.pdf', source: '河南省教育考试院', version: 'v1.1', size: '2.0 MB', enabled: false, index: '已索引', updated: '2026-11-08 15:45', pages: 54 },
    { id: 'doc-08', name: '院校专业组选科与体检要求摘编.pdf', source: '知愿内容组', version: 'v0.6', size: '980 KB', enabled: true, index: '已索引', updated: '2026-11-20 18:02', pages: 38 },
  ];

  const statuses = [
    { id: 'db', name: '数据库', detail: 'MySQL 8.0 · 主从架构 · 连接池 32', state: '正常', tone: 'ok', metric: '延迟 18 ms', checked: '20:38' },
    { id: 'redis', name: 'Redis 缓存', detail: 'Redis 7.2 · 单节点 + 持久化', state: '正常', tone: 'ok', metric: '命中率 96.8% · 延迟 2 ms', checked: '20:38' },
    { id: 'model', name: '模型服务', detail: '知愿分析模型 v1.3 · 推理集群', state: '正常', tone: 'ok', metric: '平均响应 1.8 s · 成功率 99.2%', checked: '20:37' },
    { id: 'api', name: '外部接口', detail: '省考试院数据接口 · 5 个来源', state: '延迟', tone: 'warn', metric: '平均响应 1.2 s · 今日超时 3 次', checked: '20:30' },
  ];

  const trend = {
    dates: ['11-15', '11-16', '11-17', '11-18', '11-19', '11-20', '11-21'],
    queries: [9800, 10420, 11260, 10980, 11860, 12140, 12486],
    chats: [2400, 2580, 2760, 2690, 2980, 3060, 3214],
  };

  const activity = [
    { time: '20:12', actor: '管理员', text: '清理缓存 · 苏州大学 / 江苏 / 2024 / 物理类', tone: 'blue' },
    { time: '19:40', actor: '管理员', text: '导入文档《院校专业组选科与体检要求摘编.pdf》', tone: 'blue' },
    { time: '09:41', actor: '系统', text: '索引失败《新高考选科要求对照表（2025版）.pdf》', tone: 'red' },
    { time: '09:38', actor: '管理员', text: '更新数据来源核验时间 · 河北省教育考试院', tone: 'slate' },
  ];

  const todos = [
    { id: 't1', title: '1 份文档索引失败', desc: '新高考选科要求对照表（2025版）', href: 'knowledge.html', label: '去处理', tone: 'red' },
    { id: 't2', title: '1 条缓存待核验', desc: '中央财经大学 · 河北 · 2024 · 物理类', href: 'cache.html', label: '去查看', tone: 'amber' },
    { id: 't3', title: '1 个数据来源超过 7 天未核验', desc: '江苏省教育考试院 · 上次核验 11-12', href: 'cache.html', label: '去核验', tone: 'amber' },
  ];

  const cacheTotalRecords = caches.reduce((total, item) => total + item.records, 0);
  const invalidCaches = caches.filter(item => item.status === '待核验').length;
  const indexedDocs = docs.filter(item => item.index === '已索引').length;
  const failedDocs = docs.filter(item => item.index === '失败').length;

  return {
    updatedAt: '2026-11-21 20:40',
    sources,
    caches,
    docs,
    statuses,
    trend,
    activity,
    todos,
    summary: {
      queries: 12486,
      chats: 3214,
      cacheRecords: cacheTotalRecords,
      cacheBatches: caches.length,
      cachePending: invalidCaches,
      docs: docs.length,
      docsIndexed: indexedDocs,
      docsFailed: failedDocs,
      docsEnabled: docs.filter(item => item.enabled).length,
    },
  };
})();
