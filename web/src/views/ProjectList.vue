<!--
 * @Author: lzx 1245634367@qq.com
 * @Date: 2026-08-03 22:44:32
 * @LastEditors: 17630921248 1245634367@qq.com
 * @LastEditTime: 2026-08-07 13:52:43
 * @FilePath: \feishu-work-web\web\src\views\ProjectList.vue
 * @Description: Fuck Bug
 * 微信：lizx2066
-->
<template>
  <div class="project-list">
    <div class="page-head">
      <button class="back-link" type="button" @click="router.push('/')">← 返回首页</button>
      <div class="overview-top">
        <div>
          <p class="overview-kicker">PROJECTS</p>
          <h1 class="page-title">项目管理</h1>
          <p class="overview-sub">查看项目状态与负责人，快速找到需要处理的项目。</p>
        </div>
        <div class="overview-actions">
          <t-button v-if="auth.isAdmin" theme="primary" @click="router.push('/projects/new')">＋ 新建项目</t-button>
        </div>
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-item"><span class="metric-label">符合条件的项目</span><strong class="metric-value">{{ total }}</strong></div>
      <div class="metric-item"><span class="metric-label">本页进行中</span><strong class="metric-value">{{ activeCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">本页已完成</span><strong class="metric-value">{{ completedCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">本页紧急项目</span><strong class="metric-value">{{ urgentCount }}</strong></div>
    </div>

    <div class="surface-card filter-card">
      <div class="filter-head"><div><h2>筛选项目</h2><span>按名称、状态和优先级查找</span></div><span>共 {{ total }} 项</span></div>
      <div class="toolbar">
        <t-input v-model="keyword" placeholder="搜索项目名称/合同编号" clearable style="width: 260px" @enter="applyFilters" />
        <t-select v-model="status" placeholder="状态" clearable style="width: 140px" @change="applyFilters">
          <t-option v-for="o in statusOptions" :key="o.value" :value="o.value" :label="o.label" />
        </t-select>
        <t-select v-model="priority" placeholder="优先级" clearable style="width: 140px" @change="applyFilters">
          <t-option v-for="o in priorityOptions" :key="o.value" :value="o.value" :label="o.label" />
        </t-select>
        <t-button theme="primary" @click="applyFilters">查询</t-button>
        <t-button theme="default" variant="outline" @click="resetFilters">重置</t-button>
      </div>

      <div class="quick-filters">
        <span class="quick-label">快捷筛选</span>
        <t-button size="small" variant="outline" :theme="status === 1 ? 'primary' : 'default'" @click="setStatusFilter(1)">进行中</t-button>
        <t-button size="small" variant="outline" :theme="status === 2 ? 'primary' : 'default'" @click="setStatusFilter(2)">已完成</t-button>
        <t-button size="small" variant="outline" :theme="status === 3 ? 'primary' : 'default'" @click="setStatusFilter(3)">已取消</t-button>
        <t-button size="small" variant="outline" :theme="status === 4 ? 'primary' : 'default'" @click="setStatusFilter(4)">已暂停</t-button>
        <t-button size="small" variant="outline" :theme="status === 5 ? 'primary' : 'default'" @click="setStatusFilter(5)">已失败</t-button>
        <t-button size="small" variant="outline" :theme="priority === 1 ? 'primary' : 'default'" @click="setPriorityFilter(1)">紧急</t-button>
        <t-button size="small" variant="outline" :theme="priority === 2 ? 'primary' : 'default'" @click="setPriorityFilter(2)">优先</t-button>
        <t-button size="small" variant="outline" :theme="priority === 3 ? 'primary' : 'default'" @click="setPriorityFilter(3)">普通</t-button>
      </div>
    </div>

    <div class="surface-card table-card desktop-only">
      <div class="table-head">
        <div class="table-title">项目列表</div>
        <div class="table-tip">第 {{ page }} 页 · 每页 {{ pageSize }} 项</div>
      </div>
      <t-table :data="rows" :columns="columns" :loading="loading" row-key="id" hover table-layout="fixed" />
    </div>

    <!-- 移动端卡片列表 -->
    <div class="mobile-cards">
      <div
        v-for="row in rows"
        :key="row.id"
        class="project-card surface-card"
        role="button"
        tabindex="0"
        @click="router.push({ name: 'project-detail', params: { id: row.id } })"
        @keyup.enter="router.push({ name: 'project-detail', params: { id: row.id } })"
      >
        <div class="card-head">
          <span class="card-name">{{ row.name }}</span>
          <t-tag :theme="statusTheme(row.status)" size="small" variant="light">{{ statusText(row.status) }}</t-tag>
        </div>
        <div class="card-meta">
          <t-tag :theme="priorityTheme(row.priority)" size="small" variant="light">{{ priorityText(row.priority) }}</t-tag>
          <span class="card-date">日期 {{ dateText(row.contractDate) }}</span>
        </div>
        <div class="card-info">
          <div class="info-row"><span class="info-label">合同编号</span><span class="info-value">{{ row.contractNo || '-' }}</span></div>
          <div class="info-row"><span class="info-label">合同金额</span><span class="info-value">{{ moneyText(row.contractAmount) }}</span></div>
          <div class="info-row"><span class="info-label">审批人</span><span class="info-value">{{ ownerNames(row) }}</span></div>
          <div v-if="row.remark" class="info-row"><span class="info-label">备注</span><span class="info-value">{{ row.remark }}</span></div>
        </div>
        <div class="card-actions" @click.stop>
          <t-button theme="default" variant="text" size="small" @click="router.push({ name: 'project-detail', params: { id: row.id } })">详情</t-button>
          <t-button v-if="auth.isAdmin" theme="primary" variant="text" size="small" @click="router.push({ name: 'project-edit', params: { id: row.id } })">编辑</t-button>
          <t-button v-if="auth.isAdmin" theme="danger" variant="text" size="small" @click="remove(row)">删除</t-button>
        </div>
      </div>
      <t-empty v-if="!loading && rows.length === 0" description="暂无项目数据" />
    </div>

    <div class="pager">
      <t-pagination :total="total" :page-size="pageSize" :current="page" @change="onPageChange" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Button, Tag, MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import { getProjects, deleteProject } from '../api/project';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();
const rows = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = 20;
const loading = ref(false);
const keyword = ref('');
const status = ref<number | undefined>();
const priority = ref<number | undefined>();

const statusOptions = [
  { value: 1, label: '进行中' },
  { value: 2, label: '已完成' },
  { value: 3, label: '已取消' },
  { value: 4, label: '已暂停' },
  { value: 5, label: '已失败' },
];

const priorityOptions = [
  { value: 1, label: '紧急' },
  { value: 2, label: '优先' },
  { value: 3, label: '普通' },
];

const activeCount = computed(() => rows.value.filter((i) => i.status === 1).length);
const completedCount = computed(() => rows.value.filter((i) => i.status === 2).length);
const urgentCount = computed(() => rows.value.filter((i) => i.priority === 1).length);

function statusText(s: number) {
  return ({ 1: '进行中', 2: '已完成', 3: '已取消', 4: '已暂停', 5: '已失败' } as Record<number, string>)[s] || String(s);
}
function statusTheme(s: number): 'primary' | 'default' | 'success' | 'danger' | 'warning' {
  return ({ 1: 'primary', 2: 'success', 3: 'danger', 4: 'warning', 5: 'danger' } as Record<number, 'primary' | 'default' | 'success' | 'danger' | 'warning'>)[s] || 'default';
}
function priorityText(p: number) {
  return ({ 1: '紧急', 2: '优先', 3: '普通' } as Record<number, string>)[p] || '普通';
}
function priorityTheme(p: number): 'primary' | 'default' | 'success' | 'danger' | 'warning' {
  return ({ 1: 'danger', 2: 'warning', 3: 'default' } as Record<number, 'primary' | 'default' | 'success' | 'danger' | 'warning'>)[p] || 'default';
}
function dateText(v: any) {
  return v ? String(v).slice(0, 10) : '-';
}
function moneyText(v: any) {
  if (v === null || v === undefined || v === '') return '-';
  const n = Number(v);
  return Number.isNaN(n) ? '-' : n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function ownerNames(row: any) {
  return (row.members || []).map((m: any) => m.userName || m.openId).join('、') || '-';
}

const columns = [
  {
    colKey: 'serial',
    title: '序号',
    width: 64,
    cell: (h: any, { rowIndex }: any) => (page.value - 1) * pageSize + rowIndex + 1,
  },
  { colKey: 'contractNo', title: '项目编号', minWidth: 130, cell: (h: any, { row }: any) => row?.contractNo || '-' },
  {
    colKey: 'name',
    title: '项目名称',
    width: 180,
    ellipsis: true,
    cell: (h: any, { row }: any) =>
      h(
        'a',
        {
          class: 'name-link',
          onClick: (e: any) => {
            e.stopPropagation();
            router.push({ name: 'project-detail', params: { id: row?.id } });
          },
        },
        { default: () => row?.name || '-' },
      ),
  },
  // { colKey: 'contractAmount', title: '合同金额', width: 120, cell: (h: any, { row }: any) => moneyText(row?.contractAmount) },
  {
    colKey: 'members',
    title: '审批人',
    width: 140,
    ellipsis: true,
    cell: (h: any, { row }: any) => (row?.members || []).map((m: any) => m.userName || m.openId).join('、'),
  },
  {
    colKey: 'priority',
    title: '优先级',
    width: 90,
    cell: (h: any, { row }: any) => h(Tag, { theme: priorityTheme(row?.priority), size: 'small', variant: 'light' }, { default: () => priorityText(row?.priority) }),
  },
  {
    colKey: 'status',
    title: '状态',
    width: 90,
    cell: (h: any, { row }: any) => h(Tag, { theme: statusTheme(row?.status), size: 'small', variant: 'light' }, { default: () => statusText(row?.status) }),
  },
  { colKey: 'startDate', title: '日期', minWidth: 100, cell: (h: any, { row }: any) => dateText(row?.startDate) },
  {
    colKey: 'action',
    title: '操作',
    width: 150,
    fixed: 'right',
    cell: (h: any, { row }: any) =>
      h('div', { style: 'display:flex;gap:4px;align-items:center' }, [
        h(Button, { theme: 'primary', variant: 'text', onClick: () => router.push({ name: 'project-detail', params: { id: row?.id } }) }, { default: () => '详情' }),
        auth.isAdmin ? h(Button, { theme: 'primary', variant: 'text', onClick: () => router.push({ name: 'project-edit', params: { id: row?.id } }) }, { default: () => '编辑' }) : null,
        auth.isAdmin ? h(Button, { theme: 'danger', variant: 'text', onClick: () => remove(row) }, { default: () => '删除' }) : null,
      ]),
  },
];

async function load() {
  loading.value = true;
  try {
    const res = await getProjects({ keyword: keyword.value, status: status.value, priority: priority.value, page: page.value, pageSize });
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
  keyword.value = '';
  status.value = undefined;
  priority.value = undefined;
  page.value = 1;
  load();
}

function setStatusFilter(v: number) {
  status.value = status.value === v ? undefined : v;
  page.value = 1;
  load();
}

function setPriorityFilter(v: number) {
  priority.value = priority.value === v ? undefined : v;
  page.value = 1;
  load();
}

function remove(row: any) {
  const dialog = DialogPlugin.confirm({
    header: '删除确认',
    body: `确认删除项目「${row.name}」？`,
    theme: 'warning',
    onConfirm: async () => {
      await deleteProject(row.id);
      MessagePlugin.success('已删除');
      dialog.destroy();
      load();
    },
  });
}

onMounted(load);
</script>
