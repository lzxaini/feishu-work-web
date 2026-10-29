<template>
  <div class="calendar-page">
    <div class="page-head">
      <button class="back-link" type="button" @click="router.push('/')">← 返回首页</button>
      <div class="overview-top">
        <div>
          <p class="overview-kicker">CALENDAR RULES</p>
          <h1 class="page-title">日历配置</h1>
          <p class="overview-sub">维护节假日和调休上班日，周末默认按节假日处理。</p>
        </div>
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-item"><span class="metric-label">已配置规则</span><strong class="metric-value">{{ totalCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">法定节假日</span><strong class="metric-value">{{ holidayCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">调休上班日</span><strong class="metric-value">{{ workdayCount }}</strong></div>
      <div class="metric-item"><span class="metric-label">周末默认</span><strong class="metric-value text-value">节假日</strong></div>
    </div>

    <div class="surface-card add-card">
      <div class="add-head"><div class="add-title">新增例外日期</div><span>指定日期与类型后添加</span></div>
      <div class="toolbar">
        <t-date-picker v-model="form.calDate" format="YYYY-MM-DD" placeholder="选择日期" clearable style="width: 180px" />
        <t-select v-model="form.dayType" style="width: 160px">
          <t-option label="法定节假日" :value="1" />
          <t-option label="调休上班日" :value="2" />
        </t-select>
        <t-button theme="primary" @click="add">＋ 添加规则</t-button>
      </div>
      <p class="add-tip">仅需维护例外日期，周末自动视为节假日</p>
    </div>

    <div class="surface-card table-card desktop-only">
      <div class="table-head">
        <div class="table-title">规则列表</div>
        <div class="table-tip">共 {{ totalCount }} 条</div>
      </div>
      <t-table :data="rows" :columns="columns" :loading="loading" row-key="id" hover table-layout="fixed" />
    </div>

    <!-- 移动端卡片列表 -->
    <div class="mobile-cards">
      <div v-for="row in rows" :key="row.id" class="rule-card surface-card">
        <div class="card-head">
          <span class="card-date">📅 {{ dateText(row.calDate) }}</span>
          <t-tag :theme="row.dayType === 1 ? 'danger' : 'success'" size="small" variant="light">{{ dayTypeText(row.dayType) }}</t-tag>
        </div>
        <div v-if="row.name" class="card-name">{{ row.name }}</div>
        <div class="card-actions">
          <t-button theme="danger" variant="text" size="small" @click="remove(row)">删除</t-button>
        </div>
      </div>
      <t-empty v-if="!loading && rows.length === 0" description="暂无日历规则" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Button, Tag, MessagePlugin } from 'tdesign-vue-next';
import { getCalendarRules, createCalendarRule, deleteCalendarRule } from '../api/calendar';

const router = useRouter();
const rows = ref<any[]>([]);
const loading = ref(false);
const form = ref<any>({ calDate: '', dayType: 1, name: '' });

const totalCount = computed(() => rows.value.length);
const holidayCount = computed(() => rows.value.filter((i) => i.dayType === 1).length);
const workdayCount = computed(() => rows.value.filter((i) => i.dayType === 2).length);

function dayTypeText(t: number) {
  return ({ 1: '法定节假日', 2: '调休上班日' } as Record<number, string>)[t] || String(t);
}
function dateText(v: any) {
  return v ? String(v).slice(0, 10) : '-';
}

const columns = [
  { colKey: 'calDate', title: '日期', width: 150, cell: (h: any, { row }: any) => dateText(row?.calDate) },
  {
    colKey: 'dayType',
    title: '类型',
    width: 130,
    cell: (h: any, { row }: any) => h(Tag, { theme: row?.dayType === 1 ? 'danger' : 'success', size: 'small', variant: 'light' }, { default: () => dayTypeText(row?.dayType) }),
  },
  { colKey: 'name', title: '名称', cell: (h: any, { row }: any) => row?.name || '-' },
  { colKey: 'action', title: '操作', width: 90, cell: (h: any, { row }: any) => h(Button, { theme: 'danger', variant: 'text', onClick: () => remove(row) }, { default: () => '删除' }) },
];

async function load() {
  loading.value = true;
  try {
    rows.value = await getCalendarRules();
  } finally {
    loading.value = false;
  }
}

async function add() {
  if (!form.value.calDate) return MessagePlugin.warning('请选择日期');
  await createCalendarRule(form.value);
  MessagePlugin.success('已添加');
  form.value = { calDate: '', dayType: 1, name: '' };
  load();
}

async function remove(row: any) {
  await deleteCalendarRule(row.id);
  MessagePlugin.success('已删除');
  load();
}

onMounted(load);
</script>
