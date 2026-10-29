<template>
  <div class="visual-page">
    <div class="page-head">
      <button class="back-link" type="button" @click="router.push('/stats')">← 返回报工统计</button>
      <div class="heading-row">
        <div>
          <p class="eyebrow">REPORT ANALYTICS</p>
          <h1>报工数据可视化</h1>
          <p class="subtitle">用工时趋势与人员分布查看所选范围内的报工情况。</p>
        </div>
        <span class="scope-badge">审批中 + 已通过</span>
      </div>
    </div>

    <div class="filter-panel">
      <div class="panel-title"><strong>筛选范围</strong><span>调整条件后点击查询</span></div>
      <div class="filter-row">
        <UserSelect ref="userSelectRef" v-model="filters.openId" placeholder="全部用户" width="220px" />
        <t-date-picker v-model="filters.startDate" format="YYYY-MM-DD" placeholder="开始日期" clearable style="width: 150px" />
        <span class="range-sep">至</span>
        <t-date-picker v-model="filters.endDate" format="YYYY-MM-DD" placeholder="结束日期" clearable style="width: 150px" />
        <t-button theme="primary" :loading="loading" @click="load">查询</t-button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card primary"><span>总报工时长</span><strong>{{ hours(summary.totalHours) }}<small>h</small></strong><p>所选范围内的有效工时</p></div>
      <div class="kpi-card"><span>报工人数</span><strong>{{ summary.reportedUsers }}</strong><p>至少有一条有效报工</p></div>
      <div class="kpi-card"><span>报工次数</span><strong>{{ summary.reportCount }}</strong><p>有效报工记录总数</p></div>
      <div class="kpi-card"><span>人均报工时长</span><strong>{{ averageHours }}<small>h</small></strong><p>总工时 ÷ 报工人数</p></div>
    </div>

    <div class="chart-grid">
      <section class="chart-card trend-card">
        <div class="chart-head"><div><span class="section-kicker">DAILY TREND</span><h2>按日期看工时</h2><p>最近 {{ visibleDates.length }} 个有报工的日期</p></div><span class="chart-unit">单位：小时</span></div>
        <div v-if="visibleDates.length" class="trend-plot">
          <div class="trend-axis"><span>{{ hours(maxDateHours) }}</span><span>{{ hours(maxDateHours / 2) }}</span><span>0</span></div>
          <div class="trend-bars">
            <div v-for="item in visibleDates" :key="item.date" class="trend-column" :title="`${item.date}：${hours(item.totalHours)} 小时，${item.reportCount} 次报工`">
              <div class="bar-area"><div class="trend-bar" :style="{ height: barHeight(item.totalHours, maxDateHours) }" /></div>
              <span class="date-label">{{ item.date.slice(5) }}</span>
            </div>
          </div>
        </div>
        <div v-else class="empty-chart">所选范围暂无有效报工</div>
      </section>

      <section class="chart-card split-card">
        <div class="chart-head"><div><span class="section-kicker">HOURS MIX</span><h2>工时构成</h2><p>普通工时与加班工时</p></div></div>
        <div class="split-content">
          <div class="donut" :style="donutStyle"><div><strong>{{ normalPercent }}%</strong><span>普通工时</span></div></div>
          <div class="legend">
            <div><span class="legend-dot normal" /><span>普通工时</span><strong>{{ hours(normalHours) }} h</strong></div>
            <div><span class="legend-dot overtime" /><span>加班工时</span><strong>{{ hours(overtimeHours) }} h</strong></div>
          </div>
        </div>
      </section>
    </div>

    <section class="chart-card ranking-card">
      <div class="chart-head"><div><span class="section-kicker">PEOPLE RANKING</span><h2>人员工时排行</h2><p>按总工时排序，展示前 8 位有报工的用户</p></div><span class="chart-unit">单位：小时</span></div>
      <div v-if="topUsers.length" class="ranking-list">
        <div v-for="(item, index) in topUsers" :key="item.openId" class="ranking-row">
          <span class="rank">{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="person"><strong>{{ item.name }}</strong><small>{{ item.departmentName || '未分配部门' }}</small></div>
          <div class="rank-track"><div :style="{ width: barHeight(item.totalHours, maxUserHours) }" /></div>
          <strong class="rank-value">{{ hours(item.totalHours) }} h</strong>
        </div>
      </div>
      <div v-else class="empty-chart">所选范围暂无人员工时数据</div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { getStatsDaily } from '../api/stats';
import UserSelect from '../components/UserSelect.vue';

const route = useRoute();
const router = useRouter();
const userSelectRef = ref<InstanceType<typeof UserSelect> | null>(null);
const loading = ref(false);
const rows = ref<any[]>([]);
const dateTotals = ref<any[]>([]);
const userTotals = ref<any[]>([]);
const summary = ref({ totalHours: 0, reportCount: 0, reportedUsers: 0 });
let requestId = 0;

function dateString(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function initialDate() {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return dateString(d);
}
function queryString(value: unknown) { return typeof value === 'string' ? value : ''; }
const filters = ref({
  openId: queryString(route.query.openId),
  startDate: queryString(route.query.startDate) || initialDate(),
  endDate: queryString(route.query.endDate) || dateString(new Date()),
});

function hours(value: unknown) { return (Number(value) || 0).toFixed(1); }
function barHeight(value: unknown, max: number) {
  const n = Number(value) || 0;
  return max > 0 && n > 0 ? `${n / max * 100}%` : '0%';
}
const visibleDates = computed(() => dateTotals.value.slice(-14));
const maxDateHours = computed(() => Math.max(0, ...visibleDates.value.map((x) => Number(x.totalHours) || 0)));
const topUsers = computed(() => userTotals.value.filter((x) => Number(x.totalHours) > 0).slice(0, 8));
const maxUserHours = computed(() => Math.max(0, ...topUsers.value.map((x) => Number(x.totalHours) || 0)));
const normalHours = computed(() => rows.value.reduce((sum, x) => sum + (Number(x.normalHours) || 0), 0));
const overtimeHours = computed(() => rows.value.reduce((sum, x) => sum + (Number(x.overtimeHours) || 0), 0));
const normalPercent = computed(() => {
  const total = normalHours.value + overtimeHours.value;
  return total > 0 ? Math.round(normalHours.value / total * 100) : 0;
});
const donutStyle = computed(() => ({
  background: normalHours.value + overtimeHours.value > 0
    ? `conic-gradient(#0066cc 0 ${normalHours.value / (normalHours.value + overtimeHours.value) * 100}%, #70c8ae ${normalHours.value / (normalHours.value + overtimeHours.value) * 100}% 100%)`
    : '#e8eef2',
}));
const averageHours = computed(() => summary.value.reportedUsers > 0 ? hours(summary.value.totalHours / summary.value.reportedUsers) : '0.0');

async function load() {
  if (filters.value.startDate && filters.value.endDate && filters.value.startDate > filters.value.endDate) {
    MessagePlugin.warning('开始日期不能晚于结束日期');
    return;
  }
  const current = ++requestId;
  loading.value = true;
  try {
    const params = {
      openId: filters.value.openId || undefined,
      startDate: filters.value.startDate || undefined,
      endDate: filters.value.endDate || undefined,
    };
    const res = await getStatsDaily(params);
    if (current !== requestId) return;
    rows.value = res.rows || [];
    dateTotals.value = res.dateTotals || [];
    userTotals.value = res.userTotals || [];
    summary.value = res.summary || { totalHours: 0, reportCount: 0, reportedUsers: 0 };
    if (filters.value.openId) {
      const selected = (res.users || []).find((user: any) => user.openId === filters.value.openId);
      if (selected) {
        await nextTick();
        userSelectRef.value?.addOption(selected.name, selected.openId);
      }
    }
  } catch {
    if (current === requestId) MessagePlugin.error('统计数据加载失败');
  } finally {
    if (current === requestId) loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.visual-page { width: min(100%, 1240px); margin: 0 auto; padding: 16px 0 54px; }
.back-link { padding: 0; border: 0; background: none; color: #728293; font: inherit; font-size: 13px; cursor: pointer; }
.back-link:hover { color: #0066cc; }
.heading-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; margin: 24px 0 22px; }
.eyebrow,.section-kicker { margin: 0 0 7px; color: #7890a4; font-size: 11px; font-weight: 700; letter-spacing: .15em; }
.heading-row h1 { margin: 0; color: #1b2d41; font-size: 34px; letter-spacing: -.035em; }
.subtitle { margin: 8px 0 0; color: #788898; font-size: 14px; }
.scope-badge { flex: none; padding: 8px 12px; border-radius: 8px; background: #eaf4ee; color: #408369; font-size: 12px; font-weight: 700; }
.filter-panel,.chart-card,.kpi-card { border: 1px solid #e2e8ed; border-radius: 16px; background: #fff; box-shadow: 0 8px 26px #1a354908; }
.filter-panel { padding: 20px 24px; }
.panel-title { display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px; }
.panel-title strong { color: #26394d; font-size: 16px; }.panel-title span { color: #93a1ad; font-size: 12px; }
.filter-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }.range-sep { color: #8b99a6; font-size: 12px; }
.kpi-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 14px; margin: 18px 0; }
.kpi-card { min-width: 0; padding: 21px 23px; }.kpi-card.primary { background: #f1f7fd; border-color: #dceaf6; }
.kpi-card > span { color: #8193a1; font-size: 12px; }.kpi-card strong { display: block; margin-top: 11px; color: #263d53; font-size: 29px; line-height: 1; }.kpi-card.primary strong { color: #0066cc; }.kpi-card small { margin-left: 4px; color: #8a9aa8; font-size: 13px; font-weight: 500; }.kpi-card p { margin: 12px 0 0; color: #a2aeb7; font-size: 11px; }
.chart-grid { display: grid; grid-template-columns: minmax(0,1.6fr) minmax(300px,1fr); gap: 18px; }
.chart-card { min-width: 0; padding: 24px; }.chart-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; }.chart-head h2 { margin: 0; color: #26394d; font-size: 18px; }.chart-head p { margin: 5px 0 0; color: #94a1ad; font-size: 12px; }.chart-unit { color: #9caab5; font-size: 11px; }
.trend-plot { display: flex; height: 230px; gap: 12px; margin-top: 24px; }.trend-axis { display: flex; flex-direction: column; justify-content: space-between; width: 35px; padding-bottom: 24px; color: #a2adb6; font-size: 11px; text-align: right; }
.trend-bars { display: flex; flex: 1; min-width: 0; gap: 7px; overflow-x: auto; border-bottom: 1px solid #e8edf1; background: repeating-linear-gradient(to top, transparent 0, transparent calc(50% - 1px), #edf1f4 50%, transparent calc(50% + 1px)); }
.trend-column { display: flex; flex: 1 0 25px; flex-direction: column; min-width: 25px; max-width: 62px; height: 100%; }.bar-area { display: flex; align-items: flex-end; flex: 1; }.trend-bar { width: 100%; border-radius: 5px 5px 0 0; background: linear-gradient(180deg,#4b9cde,#0066cc); }.date-label { height: 24px; padding-top: 6px; color: #95a3af; font-size: 10px; text-align: center; white-space: nowrap; }
.split-content { display: flex; flex-direction: column; align-items: center; gap: 24px; padding: 21px 0 4px; }.donut { display: grid; place-items: center; width: 180px; height: 180px; border-radius: 50%; }.donut > div { display: flex; flex-direction: column; justify-content: center; align-items: center; width: 124px; height: 124px; border-radius: 50%; background: #fff; }.donut strong { color: #263d53; font-size: 27px; }.donut span { color: #8fa0ad; font-size: 11px; }.legend { width: min(100%,280px); }.legend > div { display: flex; align-items: center; gap: 9px; padding: 7px 0; color: #758798; font-size: 12px; }.legend strong { margin-left: auto; color: #2d4256; font-size: 13px; }.legend-dot { width: 9px; height: 9px; border-radius: 50%; }.legend-dot.normal { background: #0066cc; }.legend-dot.overtime { background: #70c8ae; }
.ranking-card { margin-top: 18px; }.ranking-list { margin-top: 22px; }.ranking-row { display: grid; grid-template-columns: 36px 155px minmax(0,1fr) 72px; align-items: center; gap: 14px; padding: 10px 0; border-bottom: 1px solid #f0f3f5; }.ranking-row:last-child { border-bottom: 0; }.rank { color: #a3b0ba; font-size: 12px; font-weight: 700; }.person { display: flex; flex-direction: column; min-width: 0; gap: 3px; }.person strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #26394d; font-size: 13px; }.person small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #9aa7b1; font-size: 11px; }.rank-track { height: 9px; overflow: hidden; border-radius: 20px; background: #edf2f5; }.rank-track > div { height: 100%; border-radius: 20px; background: #69a8db; }.rank-value { color: #2e4b63; font-size: 13px; text-align: right; }
.empty-chart { display: grid; place-items: center; min-height: 220px; color: #a0abb5; font-size: 13px; }
.visual-page button:focus-visible { outline: 3px solid #66a9df; outline-offset: 3px; }
@media (max-width: 900px) { .chart-grid { grid-template-columns: 1fr; }.split-content { flex-direction: row; justify-content: center; }.kpi-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media (max-width: 720px) { .visual-page { padding-top: 4px; }.heading-row { align-items: flex-start; flex-direction: column; margin-top: 18px; }.heading-row h1 { font-size: 27px; }.scope-badge { display: none; }.filter-panel,.chart-card { padding: 18px 16px; }.filter-row > * { flex: 1 1 calc(50% - 6px); min-width: 0; }.filter-row .range-sep { display: none; }.filter-row :deep(.t-select),.filter-row :deep(.t-date-picker) { max-width: 100%; }.kpi-grid { gap: 10px; }.kpi-card { padding: 17px; }.kpi-card strong { font-size: 25px; }.split-content { flex-direction: column; }.ranking-row { grid-template-columns: 24px 95px minmax(0,1fr) 56px; gap: 8px; }.rank-value { font-size: 11px; } }
</style>
