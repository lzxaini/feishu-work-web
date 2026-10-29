<!--
 * @Author: lzx 1245634367@qq.com
 * @Date: 2026-08-03 22:44:57
 * @LastEditors: 17630921248 1245634367@qq.com
 * @LastEditTime: 2026-09-02 14:30:08
 * @FilePath: \feishu-work-web\web\src\views\ReportList.vue
 * @Description: Fuck Bug
 * 微信：lizx2066
-->
<template>
  <div class="report-list">
    <div class="page-head">
      <button type="button" class="back-link" @click="router.push('/')">← 返回首页</button>
      <div class="overview-top">
        <div>
          <p class="overview-kicker">WORK REPORTS</p>
          <h1 class="page-title">报工管理</h1>
          <p class="overview-sub">查看每条报工记录，按项目、人员和日期快速查找。</p>
        </div>
        <div class="overview-actions">
          <t-button v-if="auth.isAdmin" theme="default" variant="outline" :loading="exporting" @click="doExport">导出 Excel</t-button>
          <t-button theme="primary" @click="router.push('/reports/new')">＋ 新建报工</t-button>
        </div>
      </div>
    </div>

    <div class="metrics-grid" aria-label="报工概览">
      <div class="metric-item"><span class="metric-label">符合条件的记录</span><strong class="metric-value">{{ total }}</strong></div>
      <div class="metric-item"><span class="metric-label">本页审批中</span><strong class="metric-value">{{ pendingCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">本页已通过</span><strong class="metric-value">{{ approvedCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">本页总工时</span><strong class="metric-value">{{ totalHoursText }}<small>h</small></strong></div>
    </div>

    <div class="surface-card filter-card">
      <div class="filter-head"><div><h2>筛选记录</h2><span>组合条件，定位要查看的报工</span></div><span class="filter-count">共 {{ total }} 条</span></div>
      <div class="toolbar">
        <UserSelect v-if="auth.isAdmin" v-model="filters.userOpenId" placeholder="筛选报工人" width="180px" @change="applyFilters" />
        <t-select v-model="filters.projectId" placeholder="项目" clearable filterable style="width: 180px" @change="applyFilters">
          <t-option v-for="p in projectOptions" :key="p.id" :value="p.id" :label="p.name" />
        </t-select>
        <t-select v-model="filters.status" placeholder="状态" clearable style="width: 130px" @change="applyFilters">
          <t-option v-for="o in statusOptions" :key="o.value" :value="o.value" :label="o.label" />
        </t-select>
        <t-date-picker v-model="filters.startDate" format="YYYY-MM-DD" placeholder="开始日期" clearable style="width: 150px"
          @change="applyFilters" />
        <t-date-picker v-model="filters.endDate" format="YYYY-MM-DD" placeholder="结束日期" clearable style="width: 150px"
          @change="applyFilters" />
        <t-button theme="primary" @click="applyFilters">查询</t-button>
        <t-button theme="default" variant="outline" @click="resetFilters">重置</t-button>
      </div>

      <div class="quick-filters">
        <span class="quick-label">快捷筛选</span>
        <t-button size="small" variant="outline" :theme="filters.status === 1 ? 'primary' : 'default'"
          @click="setStatusFilter(1)">审批中</t-button>
        <t-button size="small" variant="outline" :theme="filters.status === 2 ? 'primary' : 'default'"
          @click="setStatusFilter(2)">已通过</t-button>
        <t-button size="small" variant="outline" :theme="filters.status === 3 ? 'primary' : 'default'"
          @click="setStatusFilter(3)">已驳回</t-button>
        <t-button size="small" variant="outline" :theme="filters.status === 4 ? 'primary' : 'default'"
          @click="setStatusFilter(4)">已撤销</t-button>
      </div>
    </div>

    <div class="surface-card table-card desktop-only">
      <div class="table-head">
        <div class="table-title">记录明细</div>
        <div class="table-tip">第 {{ page }} 页 · 每页 {{ pageSize }} 条</div>
      </div>
      <t-table :data="rows" :columns="columns" :loading="loading" row-key="id" hover table-layout="fixed" />
    </div>

    <!-- 移动端卡片列表 -->
    <div class="mobile-cards">
      <div v-for="row in rows" :key="row.id" class="report-card surface-card">
        <div class="card-head">
          <span class="card-name name-link" @click="goProject(row.project?.id)">{{ row.project?.name || '-' }}</span>
          <t-tag :theme="statusTheme(row.status)" size="small" variant="light">{{ statusText(row.status) }}</t-tag>
        </div>
        <div class="card-meta">
          <span class="card-date">📅 {{ dateText(row.reportDate) }}</span>
          <span class="card-hours">总 {{ row.totalHours }}h</span>
        </div>
        <div class="card-info">
          <div class="info-row"><span class="info-label">普通/加班</span><span class="info-value">{{ row.normalHours }} / {{
            row.overtimeHours }} h</span></div>
          <div class="info-row"><span class="info-label">类型</span><span class="info-value">{{ row.isHoliday ? '节假日' :
              '工作日' }}</span></div>
          <div class="info-row"><span class="info-label">报工人</span><span class="info-value">{{ row.userName || '-'
              }}</span></div>
          <div v-if="row.status === 3" class="info-row"><span class="info-label">驳回原因</span><span class="info-value">{{
            row.rejectReason || '-' }}</span></div>
        </div>
        <div class="card-actions">
          <t-button v-if="canEdit(row)" theme="primary" variant="text" size="small" @click="edit(row)">编辑</t-button>
          <t-button v-if="row.status === 1" theme="danger" variant="text" size="small"
            @click="remove(row)">撤销</t-button>
        </div>
      </div>
      <t-empty v-if="!loading && rows.length === 0" description="暂无报工数据" />
    </div>

    <div class="pager">
      <t-pagination :total="total" :page-size="pageSize" :current="page" @change="onPageChange" />
    </div>
    <t-dialog v-model:visible="editVisible" header="编辑报工" :confirm-btn="{ content: '保存', loading: saving }" @confirm="saveEdit">
      <t-form :data="editForm" label-align="top">
        <t-form-item label="项目"><t-select v-model="editForm.projectId" :disabled="!auth.isAdmin" filterable style="width:100%"><t-option v-for="p in projectOptions" :key="p.id" :value="p.id" :label="p.name" /></t-select></t-form-item>
        <t-form-item label="报工日期"><t-date-picker v-model="editForm.reportDate" :disabled="!auth.isAdmin" format="YYYY-MM-DD" style="width:100%" /></t-form-item>
        <t-form-item label="普通时长"><t-input-number v-model="editForm.normalHours" :min="0" :max="24" :step="0.5" style="width:100%" /></t-form-item>
        <t-form-item label="加班时长"><t-input-number v-model="editForm.overtimeHours" :min="0" :max="24" :step="0.5" style="width:100%" /></t-form-item>
        <t-form-item label="备注"><t-textarea v-model="editForm.remark" :maxlength="500" /></t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Button, Tag, MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import { getReports, deleteReport, exportReports, updateReport } from '../api/report';
import { getProjects } from '../api/project';
import UserSelect from '../components/UserSelect.vue';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();
const exporting = ref(false);
const rows = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = 20;
const loading = ref(false);
const projectOptions = ref<any[]>([]);
const filters = ref<any>({});
const editVisible = ref(false);
const saving = ref(false);
const editForm = ref<any>({});
const editId = ref<number | null>(null);

const statusOptions = [
  { value: 1, label: '审批中' },
  { value: 2, label: '已通过' },
  { value: 3, label: '已驳回' },
  { value: 4, label: '已撤销' },
];

const pendingCount = computed(() => rows.value.filter((i) => i.status === 1).length);
const approvedCount = computed(() => rows.value.filter((i) => i.status === 2).length);
const totalHoursText = computed(() => {
  const sum = rows.value.reduce((acc: number, i: any) => acc + (Number(i.totalHours) || 0), 0);
  return sum.toFixed(1);
});

function statusText(s: number) {
  return ({ 1: '审批中', 2: '已通过', 3: '已驳回', 4: '已撤销' } as Record<number, string>)[s] || String(s);
}
function statusTheme(s: number): 'primary' | 'default' | 'success' | 'danger' | 'warning' {
  return ({ 1: 'primary', 2: 'success', 3: 'danger', 4: 'default' } as Record<number, 'primary' | 'default' | 'success' | 'danger' | 'warning'>)[s] || 'default';
}
function dateText(v: any) {
  return v ? String(v).slice(0, 10) : '-';
}

const columns = [
  // { colKey: 'contractNo', title: '项目编号', width: 150, cell: (h: any, { row }: any) => row?.project?.contractNo || '-' },
  {
    colKey: 'project.name',
    title: '项目',
    minWidth: 100,
    ellipsis: true,
    cell: (h: any, { row }: any) => {
      const pid = row?.project?.id;
      return h(
        'a',
        {
          class: 'name-link',
          onClick: (e: any) => {
            e.stopPropagation();
            if (pid) router.push({ name: 'project-detail', params: { id: pid } });
          },
        },
        { default: () => row?.project?.name || '-' },
      );
    },
  },
  { colKey: 'reportDate', title: '日期', width: 150, cell: (h: any, { row }: any) => dateText(row?.reportDate) },
  { colKey: 'hours', title: '普通/加班', width: 110, cell: (h: any, { row }: any) => `${row?.normalHours ?? 0} / ${row?.overtimeHours ?? 0} h` },
  { colKey: 'totalHours', title: '总时长', width: 90 },
  {
    colKey: 'isHoliday',
    title: '类型',
    width: 90,
    cell: (h: any, { row }: any) => h(Tag, { theme: row?.isHoliday ? 'warning' : 'success', size: 'small', variant: 'light' }, { default: () => (row?.isHoliday ? '节假日' : '工作日') }),
  },
  {
    colKey: 'status',
    title: '状态',
    width: 90,
    cell: (h: any, { row }: any) => h(Tag, { theme: statusTheme(row?.status), size: 'small', variant: 'light' }, { default: () => statusText(row?.status) }),
  },
  { colKey: 'userName', title: '报工人', width: 100 },
  {
    colKey: 'rejectReason',
    title: '驳回原因',
    minWidth: 140,
    ellipsis: true,
    cell: (h: any, { row }: any) => (row?.status === 3 ? row?.rejectReason || '-' : ''),
  },
  {
    colKey: 'action',
    title: '操作',
    width: 150,
    fixed: 'right',
    cell: (h: any, { row }: any) =>
      h('div', { style: 'display:flex;gap:4px;align-items:center' }, [
        canEdit(row) ? h(Button, { theme: 'primary', variant: 'text', onClick: () => edit(row) }, { default: () => '编辑' }) : null,
        row?.status === 1 ? h(Button, { theme: 'danger', variant: 'text', onClick: () => remove(row) }, { default: () => '撤销' }) : null,
      ]),
  },
];

async function load() {
  loading.value = true;
  try {
    const res = await getReports({ ...filters.value, page: page.value, pageSize });
    rows.value = res.items;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
}

function onPageChange(pageInfo: any) {
  page.value = pageInfo.current;
  load();
}

function applyFilters() {
  page.value = 1;
  load();
}

function resetFilters() {
  filters.value = {};
  page.value = 1;
  load();
}

function setStatusFilter(v: number) {
  filters.value = { ...filters.value, status: filters.value.status === v ? undefined : v };
  page.value = 1;
  load();
}

function goProject(pid: any) {
  if (pid) router.push({ name: 'project-detail', params: { id: pid } });
}

async function doExport() {
  exporting.value = true;
  try {
    const blob = await exportReports({
      startDate: filters.value.startDate || undefined,
      endDate: filters.value.endDate || undefined,
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const range = filters.value.startDate || filters.value.endDate ? `_${filters.value.startDate || ''}~${filters.value.endDate || ''}` : '';
    a.href = url;
    a.download = `报工记录${range}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    MessagePlugin.success('已导出');
  } catch (e: any) {
    MessagePlugin.error('导出失败：' + (e?.message || '未知错误'));
  } finally {
    exporting.value = false;
  }
}

function canEdit(row: any) {
  return auth.isAdmin || (row.status === 1 && row.userOpenId === auth.user?.openId);
}

function edit(row: any) {
  editId.value = row.id;
  editForm.value = { projectId: row.projectId, reportDate: dateText(row.reportDate), normalHours: row.normalHours, overtimeHours: row.overtimeHours, remark: row.remark || '' };
  editVisible.value = true;
}

async function saveEdit() {
  if (editId.value === null) return;
  const form = editForm.value;
  if (!form.projectId || !form.reportDate) return MessagePlugin.warning('请选择项目和日期');
  if (Number(form.normalHours) + Number(form.overtimeHours) <= 0) return MessagePlugin.warning('总时长必须大于 0');
  saving.value = true;
  try {
    await updateReport(editId.value, form);
    editVisible.value = false;
    MessagePlugin.success('报工已更新');
    await load();
  } finally {
    saving.value = false;
  }
}

function remove(row: any) {
  const dialog = DialogPlugin.confirm({
    header: '撤销确认',
    body: `确认撤销 ${String(row.reportDate).slice(0, 10)} 的报工？`,
    theme: 'warning',
    onConfirm: async () => {
      await deleteReport(row.id);
      MessagePlugin.success('已撤销');
      dialog.destroy();
      load();
    },
  });
}

onMounted(async () => {
  const res = await getProjects({ pageSize: 100 });
  projectOptions.value = res.items;
  load();
});
</script>
