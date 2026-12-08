<!--
 * @Author: lzx 1245634367@qq.com
 * @Date: 2026-08-03 22:45:00
 * @LastEditors: 17630921248 1245634367@qq.com
 * @LastEditTime: 2026-08-07 16:14:51
 * @FilePath: \feishu-work-web\web\src\views\ReportForm.vue
 * @Description: Fuck Bug
 * 微信：lizx2066
-->
<template>
  <div class="report-form-page">
    <div class="page-head">
      <button type="button" class="back-btn" @click="router.push('/reports')">← 报工管理</button>
      <div class="heading-row">
        <div><div class="page-kicker">WORK REPORT</div><h1>开始报工</h1><p>记录项目工时，提交后可在报工管理中查看进度。</p></div>
        <div class="head-date"><span>今天</span><strong>{{ todayStr() }}</strong></div>
      </div>
    </div>

    <div class="surface-card form-card">
      <t-form :data="form" label-align="top">
        <div class="form-section-head"><h2>报工信息</h2><span>01 / 03</span></div>
        <div class="field-grid">
        <t-form-item label="项目" required-mark>
          <t-input
            readonly
            :model-value="selectedProjectName"
            placeholder="点击选择项目"
            style="width: 100%; cursor: pointer"
            @click="openProjectPicker"
          >
            <template #suffixIcon>
              <span style="color: #c2c2c7; font-size: 12px">▾</span>
            </template>
          </t-input>
        </t-form-item>
        <t-form-item label="报工日期" required-mark>
          <t-date-picker
            v-model="form.reportDate"
            format="YYYY-MM-DD"
            :disable-date="(d: any) => new Date(d).getTime() > Date.now()"
            :cell="renderReportDateCell"
            :popup-props="{ overlayClassName: 'report-calendar', onVisibleChange: onCalendarVisibleChange }"
            placeholder="选择日期"
            style="width: 100%"
            @change="checkHoliday"
            @month-change="calendarMonth = $event.month"
            @year-change="calendarYear = $event.year"
          />
        </t-form-item>
        </div>

        <div class="form-divider" />
        <div class="form-section-head"><h2>填写工时</h2><span>02 / 03</span></div>
        <div class="field-grid">
        <t-form-item label="普通时长">
          <t-input-number
            v-model="form.normalHours"
            :disabled="quota.remaining === 0"
            :min="0"
            :max="quota.remaining"
            :step="0.5"
            style="width: 100%"
          />
        </t-form-item>
        <t-form-item label="加班时长">
          <t-input-number
            v-model="form.overtimeHours"
            :disabled="!canFillOvertime"
            :min="0"
            :max="24"
            :step="0.5"
            style="width: 100%"
          />
        </t-form-item>
        </div>
        <div class="field-tips">
          <p v-if="quota.remaining > 0">普通时长：所选日期还可报 {{ quota.remaining }}h（普通额度用完后才可填写加班）</p>
          <p v-else>普通时长：所选日期已报满 {{ quota.limit }}h，普通时长不可再报</p>
          <p v-if="quota.userHolidayEnabled === false">加班时长：您已被禁止填写加班申请，请联系管理员</p>
          <p v-else>加班时长：{{ canFillOvertime ? '可填写，>0 将走审批' : '普通额度未用完，暂不可填写加班' }}</p>
        </div>
        <div class="hours-summary">
          <div><span>本次合计</span><strong>{{ totalHoursText }}<small>小时</small></strong></div>
          <div><span>普通工时</span><strong>{{ Number(form.normalHours) || 0 }}<small>小时</small></strong></div>
          <div><span>加班工时</span><strong>{{ Number(form.overtimeHours) || 0 }}<small>小时</small></strong></div>
        </div>

        <div class="form-divider" />
        <div class="form-section-head"><h2>提交确认</h2><span>03 / 03</span></div>
        <t-form-item v-if="needApproval" label="指定审批人" required-mark>
          <UserSelect v-model="form.approverOpenId" placeholder="默认项目审批人，可改为其他审批人" />
        </t-form-item>

        <t-form-item v-if="holiday !== null" label="审批方式">
          <t-alert
            :theme="holiday || form.overtimeHours > 0 ? 'warning' : 'success'"
            :message="holiday ? '该日期为节假日，报工将全部走审批（默认指定项目审批人）' : form.overtimeHours > 0 ? '已填写加班时长，报工将走审批（默认指定项目审批人）' : '工作日且无加班，报工免审批直接生效'"
          />
        </t-form-item>

        <t-form-item label="备注">
          <t-textarea v-model="form.remark" :maxlength="500" placeholder="备注（可选）" />
        </t-form-item>

        <div class="form-actions">
          <div class="submit-state" :class="{ approval: needApproval }"><span class="state-dot" />{{ holiday === null ? '正在确认审批方式' : needApproval ? '提交后等待审批' : '提交后直接生效' }}</div>
          <t-button theme="default" variant="text" size="large" @click="router.push('/reports')">取消</t-button>
          <t-button theme="primary" size="large" :loading="saving" @click="save">提交报工</t-button>
        </div>
      </t-form>
    </div>

    <t-dialog v-model:visible="projectPickerVisible" header="选择项目" :footer="false" width="92%">
      <div class="picker-toolbar">
        <t-tabs v-model="projectTab" :tabs-dividers="false" @change="onProjectTabChange">
          <t-tab-panel value="mine" label="历史填报" />
          <t-tab-panel value="all" label="所有项目" />
        </t-tabs>
        <t-input v-model="projectKeyword" placeholder="搜索项目名称/合同编号" clearable style="width: 100%;margin-top: 20px;" @enter="searchProjectRows" @clear="searchProjectRows" />
      </div>
      <t-table
        :data="projectRows"
        :columns="projectColumns"
        row-key="id"
        hover
        :loading="projectLoading"
        table-layout="fixed"
        @row-click="pickProject"
      />
      <div class="picker-pager">
        <span class="picker-tip">共 {{ projectTotal }} 个项目，点击行选择</span>
        <t-pagination :total="projectTotal" :page-size="projectPageSize" :current="projectPage" @change="onProjectPageChange" />
      </div>
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin, Tag } from 'tdesign-vue-next';
import UserSelect from '../components/UserSelect.vue';
import { getProjects } from '../api/project';
import { createReport, isHoliday, getReportQuota, getReportCalendarHours, type ReportCalendarHours } from '../api/report';

const router = useRouter();
const saving = ref(false);
const projects = ref<any[]>([]);
const holiday = ref<boolean | null>(null);
const quota = ref<any>({ limit: 8, used: 0, remaining: 8, userHolidayEnabled: true });

// 项目选择弹窗
const projectPickerVisible = ref(false);
const projectTab = ref('mine'); // mine 我的项目 / all 所有项目
const projectKeyword = ref('');
const projectRows = ref<any[]>([]);
const projectLoading = ref(false);
const projectTotal = ref(0);
const projectPage = ref(1);
const projectPageSize = 10;

function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const form = ref<any>({
  projectId: undefined,
  reportDate: todayStr(),
  normalHours: 0,
  overtimeHours: 0,
  remark: '',
  approverOpenId: '',
});

const calendarVisible = ref(false);
const calendarYear = ref(new Date().getFullYear());
const calendarMonth = ref(new Date().getMonth());
const calendarHours = ref<ReportCalendarHours>();

function onCalendarVisibleChange(visible: boolean) {
  if (visible) {
    const [year, month] = (form.value.reportDate || todayStr()).split('-').map(Number);
    calendarYear.value = year;
    calendarMonth.value = month - 1;
  }
  calendarVisible.value = visible;
}

watch([calendarVisible, calendarYear, calendarMonth], async ([visible, year, month], _, onCleanup) => {
  calendarHours.value = undefined;
  if (!visible) return;
  let current = true;
  onCleanup(() => { current = false; });
  try {
    const result = await getReportCalendarHours(`${year}-${String(month + 1).padStart(2, '0')}`);
    if (current) calendarHours.value = result;
  } catch {
    // 请求层已提示失败，日期仍可选择。
  }
});

function renderReportDateCell(_h: typeof h, { value }: { value: string | number | Date }) {
  const date = typeof value === 'string' ? value.slice(0, 10) : todayStr(new Date(value));
  const summary = date <= todayStr() ? calendarHours.value : undefined;
  const hours = summary?.days[date];
  const status = !hours ? 'empty' : hours.normalHours >= (summary?.limit ?? Infinity) ? 'full' : 'partial';
  const statusLabel = { empty: '未报工', full: '普通工时已报满', partial: '普通工时未报满' };
  const normalHours = hours?.normalHours ?? 0;
  const overtimeHours = hours?.overtimeHours ?? 0;
  return h('span', {
    class: ['report-date-cell', summary && `is-${status}`],
    title: summary ? `${date} · ${statusLabel[status]} · 普通 ${normalHours} 小时 · 加班 ${overtimeHours} 小时` : undefined,
  }, [
    h('span', { class: 'report-date-number' }, Number(date.slice(-2))),
    summary ? h('small', { class: 'report-date-hours' }, [
      `${normalHours}h`,
      ...(overtimeHours > 0 ? [h('wbr'), `+${overtimeHours}h`] : []),
    ]) : null,
  ]);
}

// 是否需审批：节假日 或 加班>0
const needApproval = computed(() => holiday.value === true || form.value.overtimeHours > 0);
const totalHoursText = computed(() => (Number(form.value.normalHours || 0) + Number(form.value.overtimeHours || 0)).toFixed(1));

// 是否可填写加班：用户未被禁止，且（节假日 或 普通额度已用完）
const canFillOvertime = computed(
  () => quota.value.userHolidayEnabled !== false && (holiday.value === true || quota.value.remaining === 0),
);

const selectedProjectName = computed(() => {
  const p =
    projects.value.find((x: any) => x.id === form.value.projectId) ||
    projectRows.value.find((x: any) => x.id === form.value.projectId);
  return p?.name || '';
});

function defaultApproverOpenId() {
  const p =
    projects.value.find((x: any) => x.id === form.value.projectId) ||
    projectRows.value.find((x: any) => x.id === form.value.projectId);
  return p?.members?.[0]?.openId || '';
}

// 选择项目后默认审批人为项目负责人
function onProjectChange() {
  form.value.approverOpenId = defaultApproverOpenId();
}

const projectColumns = computed(() => {
  const cols: any[] = [
    { colKey: 'contractNo', title: '项目编号', minWidth: 200, cell: (h: any, { row }: any) => row?.contractNo || '-' },
    { colKey: 'name', title: '项目名称', minWidth: 200, ellipsis: true },
    { colKey: 'description', title: '项目描述', minWidth: 200, ellipsis: true },
    { colKey: 'members', title: '审批人', width: 140, ellipsis: true, cell: (h: any, { row }: any) => (row?.members || []).map((m: any) => m.userName || m.openId).join('、') || '-' },
    { colKey: 'status', title: '状态', width: 80, cell: (h: any, { row }: any) => h(Tag, { theme: 'primary', variant: 'light' }, { default: () => '进行中' }) },
  ];
  // 我的项目页签：展示最近一次报工日期
  if (projectTab.value === 'mine') {
    cols.splice(2, 0, {
      colKey: 'lastReportAt',
      title: '上次填报',
      minWidth: 150,
      cell: (h: any, { row }: any) => (row?.lastReportAt ? String(row.lastReportAt).slice(0, 10) : '-'),
    });
  }
  return cols;
});

function openProjectPicker() {
  projectTab.value = 'mine';
  projectKeyword.value = '';
  projectPage.value = 1;
  loadProjectRows();
  projectPickerVisible.value = true;
}

async function loadProjectRows() {
  projectLoading.value = true;
  try {
    const params: any = { keyword: projectKeyword.value, page: projectPage.value, pageSize: projectPageSize };
    if (projectTab.value === 'mine') params.my = 1; // 我的项目：按最近报工时间倒序
    else params.status = 1; // 所有项目：进行中
    const res = await getProjects(params);
    projectRows.value = res.items;
    projectTotal.value = res.total;
  } finally {
    projectLoading.value = false;
  }
}

// 切换页签：重置到第 1 页再加载
function onProjectTabChange() {
  projectPage.value = 1;
  loadProjectRows();
}

// 搜索：重置到第 1 页再加载
function searchProjectRows() {
  projectPage.value = 1;
  loadProjectRows();
}

function onProjectPageChange(pageInfo: any) {
  projectPage.value = pageInfo.current;
  loadProjectRows();
}

function pickProject({ row }: any) {
  form.value.projectId = row.id;
  onProjectChange();
  projectPickerVisible.value = false;
}

// 变为需审批时：未指定审批人则自动默认项目负责人
watch(needApproval, (v) => {
  if (v && !form.value.approverOpenId) form.value.approverOpenId = defaultApproverOpenId();
});

async function loadQuota() {
  if (!form.value.reportDate) {
    quota.value = { limit: 8, used: 0, remaining: 8, userHolidayEnabled: true };
    return;
  }
  const res = await getReportQuota(form.value.reportDate);
  quota.value = res;
  // 普通时长：有余额默认剩余额度、无余额为 0（禁用）；加班时长重置为 0（有余额时禁填加班）
  form.value.normalHours = res.used > 0 ? res.remaining : 0;
  form.value.overtimeHours = 0;
}

async function checkHoliday(date: string) {
  if (!date) return (holiday.value = null);
  const res = await isHoliday(date);
  holiday.value = res.isHoliday;
  await loadQuota();
}

async function save() {
  if (!form.value.projectId) return MessagePlugin.warning('请选择项目');
  if (!form.value.reportDate) return MessagePlugin.warning('请选择报工日期');
  if (form.value.normalHours + form.value.overtimeHours <= 0) return MessagePlugin.warning('总时长必须大于 0');
  if (form.value.overtimeHours > 0 && quota.value.userHolidayEnabled === false) {
    return MessagePlugin.warning('您已被禁止填写加班申请');
  }
  const needApprove = holiday.value === true || form.value.overtimeHours > 0;
  if (needApprove && !form.value.approverOpenId) return MessagePlugin.warning('该报工需审批，请选择指定审批人');
  saving.value = true;
  try {
    await createReport({ ...form.value, approverOpenId: form.value.approverOpenId || undefined });
    MessagePlugin.success(needApprove ? '已提交，等待指定审批人审批' : '已提交，报工生效');
    router.push('/reports');
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  const res = await getProjects({ pageSize: 100 });
  projects.value = res.items.filter((p: any) => p.status === 1);
  // 默认今天：加载当天节假日提示与普通时长额度
  if (form.value.reportDate) await checkHoliday(form.value.reportDate);
});
</script>

<style>
.report-calendar .t-date-picker__panel-date {
  width: min(330px, calc(100vw - 24px));
  min-width: 0;
  padding: 12px;
}

.report-calendar .t-date-picker__table table {
  table-layout: fixed;
}

.report-calendar .t-date-picker__cell-inner {
  width: calc(100% - 4px);
  height: 42px;
  margin: 2px;
  border-radius: 8px;
}

.report-calendar .report-date-cell {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 2px;
  width: 100%;
  height: 100%;
  border: 1px solid transparent;
  border-radius: inherit;
  box-sizing: border-box;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.report-calendar .report-date-number {
  font-size: 13px;
  font-weight: 600;
}

.report-calendar .report-date-hours {
  max-width: 100%;
  font-size: 11px;
  font-weight: 600;
}

.report-calendar .is-empty { color: #9d302c; background: #fff1f0; }
.report-calendar .is-partial { color: #7a550a; background: #fff5d7; }
.report-calendar .is-full { color: #205f43; background: #e9f6ee; }

.report-calendar .t-date-picker__cell--additional .report-date-cell {
  opacity: 0.76;
}

.report-calendar .t-date-picker__cell:not(.t-date-picker__cell--disabled):hover .report-date-cell,
.report-calendar .t-date-picker__cell--active .report-date-cell {
  border-color: var(--td-brand-color);
}

.report-calendar .t-date-picker__cell--active .report-date-cell {
  box-shadow: inset 0 0 0 1px var(--td-brand-color);
  opacity: 1;
}
</style>

<style scoped>
.report-form-page {
  width: min(100%, 1000px);
  margin: 0 auto;
  padding: 16px 0 64px;
}

.page-head { margin-bottom: 24px; }
.back-btn {
  padding: 0;
  border: 0;
  background: none;
  color: #667789;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.back-btn:hover { color: #0066cc; }
.heading-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: 24px;
}
.page-kicker {
  margin-bottom: 7px;
  color: #758fa4;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .15em;
}
.heading-row h1 {
  margin: 0;
  color: #1b2d41;
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -.035em;
}
.heading-row p {
  margin: 8px 0 0;
  color: #788898;
  font-size: 14px;
}
.head-date {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 4px;
  text-align: right;
}
.head-date span { color: #99a6b2; font-size: 11px; }
.head-date strong { color: #536b80; font-size: 13px; font-weight: 600; }

.form-card {
  padding: 36px 42px 32px;
  border-color: #e1e6eb;
  border-radius: 20px;
  box-shadow: 0 12px 36px rgba(24, 44, 65, .045);
}
.form-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 21px;
}
.form-section-head h2 {
  margin: 0;
  color: #1d3044;
  font-size: 18px;
  font-weight: 700;
}
.form-section-head span {
  color: #a3afba;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .08em;
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 22px;
}
.field-grid :deep(.t-input),
.field-grid :deep(.t-date-picker),
.field-grid :deep(.t-input-number) { width: 100%; }
.form-divider {
  height: 1px;
  margin: 29px 0;
  background: #edf0f2;
}
.field-tips {
  padding: 11px 14px;
  border-radius: 9px;
  background: #f6f8fa;
  color: #687d90;
  font-size: 12px;
}
.field-tips p { margin: 3px 0; line-height: 1.5; }
.hours-summary {
  display: grid;
  grid-template-columns: 1.15fr 1fr 1fr;
  gap: 18px;
  margin-top: 20px;
  padding: 20px 22px;
  border: 1px solid #dce9f4;
  border-radius: 12px;
  background: #f5f9fd;
}
.hours-summary > div { display: flex; flex-direction: column; gap: 6px; }
.hours-summary span { color: #698096; font-size: 12px; }
.hours-summary strong { color: #233f5a; font-size: 25px; line-height: 1.1; }
.hours-summary > div:first-child strong { color: #0066cc; }
.hours-summary small {
  margin-left: 5px;
  color: #8395a5;
  font-size: 12px;
  font-weight: 500;
}
.form-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 28px;
  padding-top: 23px;
  border-top: 1px solid #edf0f2;
}
.submit-state {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-right: auto;
  color: #398565;
  font-size: 12px;
}
.submit-state.approval { color: #a87632; }
.state-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.form-actions :deep(.t-button--theme-primary) {
  min-width: 132px;
  background: #0066cc;
  border-color: #0066cc;
}
.picker-toolbar { margin-bottom: 12px; }
.picker-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.picker-tip { color: #86868b; font-size: 12px; }
.report-form-page button:focus-visible {
  outline: 3px solid #66a9df;
  outline-offset: 3px;
}

@media (max-width: 720px) {
  .report-form-page { padding-top: 4px; }
  .heading-row { margin-top: 20px; }
  .heading-row h1 { font-size: 27px; }
  .head-date { display: none; }
  .form-card { padding: 24px 20px; border-radius: 16px; }
  .field-grid { grid-template-columns: 1fr; }
  .form-divider { margin: 23px 0; }
  .hours-summary { gap: 8px; padding: 17px 13px; }
  .hours-summary strong { font-size: 21px; }
  .hours-summary small { display: block; margin: 4px 0 0; }
  .form-actions { flex-wrap: wrap; }
  .submit-state { width: 100%; }
  .form-actions :deep(.t-button--theme-primary) { flex: 1; }
}
</style>
