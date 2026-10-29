<!--
 * @Author: 17630921248 1245634367@qq.com
 * @Date: 2026-08-04 15:43:50
 * @LastEditors: 17630921248 1245634367@qq.com
 * @LastEditTime: 2026-08-04 15:43:51
 * @FilePath: \feishu-work-web\web\src\views\ApprovalView.vue
 * @Description: Fuck Bug
 * 微信：lizx2066
-->
<!--
 * @Description: 审批管理页（系统内审批）
-->
<template>
  <div class="approval-page">
    <div class="page-head">
      <button class="back-link" type="button" @click="router.push('/')">← 返回首页</button>
      <div class="overview-top">
        <div>
          <p class="overview-kicker">APPROVALS</p>
          <h1 class="page-title">审批管理</h1>
          <p class="overview-sub">处理指派给你的报工申请，核对工时后作出决定。</p>
        </div>
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-item"><span class="metric-label">待处理申请</span><strong class="metric-value">{{ total }}</strong></div>
      <div class="metric-item"><span class="metric-label">普通工时</span><strong class="metric-value">{{ normalHoursText }}<small>h</small></strong></div>
      <div class="metric-item"><span class="metric-label">加班工时</span><strong class="metric-value">{{ overtimeHoursText }}<small>h</small></strong></div>
      <div class="metric-item"><span class="metric-label">合计工时</span><strong class="metric-value">{{ totalHoursText }}<small>h</small></strong></div>
    </div>

    <div class="surface-card table-card desktop-only">
      <div class="table-head">
        <div class="table-title">待审批报工</div>
        <div class="table-tip">共 {{ total }} 项待处理</div>
      </div>
      <t-table :data="rows" :columns="columns" :loading="loading" row-key="id" hover table-layout="fixed" />
    </div>

    <!-- 移动端卡片列表 -->
    <div class="mobile-cards">
      <div v-for="row in rows" :key="row.id" class="approval-card surface-card">
        <div class="card-head">
          <span class="card-name">{{ row.project?.name || '-' }}</span>
          <t-tag theme="primary" size="small" variant="light">待审批</t-tag>
        </div>
        <div class="card-meta">
          <span class="card-date">📅 {{ dateText(row.reportDate) }}</span>
          <span class="card-hours">总 {{ row.totalHours }}h</span>
        </div>
        <div class="card-info">
          <div class="info-row"><span class="info-label">报工人</span><span class="info-value">{{ row.userName || '-' }}</span></div>
          <div class="info-row"><span class="info-label">普通/加班</span><span class="info-value">{{ row.normalHours }} / {{ row.overtimeHours }} h</span></div>
          <div v-if="row.remark" class="info-row"><span class="info-label">备注</span><span class="info-value">{{ row.remark }}</span></div>
        </div>
        <div class="card-actions">
          <t-button theme="success" variant="outline" size="small" @click="approve(row)">通过</t-button>
          <t-button theme="danger" variant="outline" size="small" @click="openReject(row)">驳回</t-button>
        </div>
      </div>
      <t-empty v-if="!loading && rows.length === 0" description="暂无待审批报工" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Button, MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import { getPendingApprovals, approveReport, rejectReport } from '../api/approval';

const router = useRouter();
const rows = ref<any[]>([]);
const loading = ref(false);

const total = computed(() => rows.value.length);
const normalHoursText = computed(() => {
  const sum = rows.value.reduce((acc: number, i: any) => acc + (Number(i.normalHours) || 0), 0);
  return sum.toFixed(1);
});
const overtimeHoursText = computed(() => {
  const sum = rows.value.reduce((acc: number, i: any) => acc + (Number(i.overtimeHours) || 0), 0);
  return sum.toFixed(1);
});
const totalHoursText = computed(() => {
  const sum = rows.value.reduce((acc: number, i: any) => acc + (Number(i.totalHours) || 0), 0);
  return sum.toFixed(1);
});

function dateText(v: any) {
  return v ? String(v).slice(0, 10) : '-';
}

const columns = [
  { colKey: 'project.name', title: '项目', minWidth: 140, ellipsis: true },
  { colKey: 'reportDate', title: '日期', width: 110, cell: (h: any, { row }: any) => dateText(row?.reportDate) },
  { colKey: 'userName', title: '报工人', width: 110 },
  { colKey: 'hours', title: '普通/加班', width: 110, cell: (h: any, { row }: any) => `${row?.normalHours ?? 0} / ${row?.overtimeHours ?? 0} h` },
  { colKey: 'totalHours', title: '总时长', width: 90 },
  { colKey: 'remark', title: '备注', minWidth: 140, ellipsis: true, cell: (h: any, { row }: any) => row?.remark || '-' },
  {
    colKey: 'action',
    title: '操作',
    width: 160,
    fixed: 'right',
    cell: (h: any, { row }: any) =>
      h('div', { style: 'display:flex;gap:4px;align-items:center' }, [
        h(Button, { theme: 'success', variant: 'outline', size: 'small', onClick: () => approve(row) }, { default: () => '通过' }),
        h(Button, { theme: 'danger', variant: 'outline', size: 'small', onClick: () => openReject(row) }, { default: () => '驳回' }),
      ]),
  },
];

async function load() {
  loading.value = true;
  try {
    rows.value = await getPendingApprovals();
  } finally {
    loading.value = false;
  }
}

function approve(row: any) {
  const dialog = DialogPlugin.confirm({
    header: '审批通过',
    body: `确认通过 ${row.userName || ''} 于 ${dateText(row.reportDate)} 的报工（${row.normalHours}/${row.overtimeHours}h）？`,
    theme: 'success',
    confirmBtn: { content: '通过', theme: 'success' },
    onConfirm: async () => {
      await approveReport(row.id);
      MessagePlugin.success('已通过');
      dialog.destroy();
      load();
    },
  });
}

function openReject(row: any) {
  rejectTarget.value = row;
  rejectReason.value = '';
  const dialog = DialogPlugin({
    header: '审批驳回',
    theme: 'warning',
    confirmBtn: { content: '驳回', theme: 'danger' },
    body: () =>
      h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, [
        h('p', { style: 'margin:0;color:#86868b;font-size:13px' }, `将驳回 ${row.userName || ''} 的报工，可填写原因：`),
        h('input', {
          value: rejectReason.value,
          onInput: (e: any) => (rejectReason.value = e.target.value),
          placeholder: '驳回原因（选填）',
          style: 'padding:8px 12px;border:1px solid #dcdcdc;border-radius:8px;font-size:14px;',
        }),
      ]),
    onConfirm: async () => {
      await rejectReport(rejectTarget.value.id, rejectReason.value || undefined);
      MessagePlugin.success('已驳回');
      dialog.destroy();
      load();
    },
  });
}

const rejectReason = ref('');
const rejectTarget = ref<any>(null);

onMounted(load);
</script>
