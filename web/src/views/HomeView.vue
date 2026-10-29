<template>
  <div class="home">
    <div class="ambient-bg" aria-hidden="true">
      <span class="ambient-orb orb-blue" />
      <span class="ambient-orb orb-mint" />
      <span class="ambient-orb orb-lilac" />
    </div>
    <header class="home-heading">
      <div>
        <div class="eyebrow">工作台 <span>/</span> {{ todayLabel }}</div>
        <h1 id="home-title">你好，{{ auth.user?.name || '同事' }}</h1>
        <p>开始今天的工作。</p>
      </div>
      <span class="heading-mark" aria-hidden="true">WORKSPACE / 01</span>
    </header>

    <div class="workspace-grid">
      <section class="feature-panel" aria-labelledby="feature-title">
        <div class="feature-text">
          <span class="feature-kicker">快速开始</span>
          <h2 id="feature-title">记录今天的工作时间</h2>
          <p>选择项目、填写工时，几步完成报工。</p>
        </div>
        <button class="feature-action" type="button" @click="go('/reports/new')">新建报工 <span aria-hidden="true">→</span></button>
      </section>

      <section class="work-panel" aria-labelledby="work-title">
        <div class="panel-heading"><h2 id="work-title">常用入口</h2><span>日常工作</span></div>
        <button v-for="item in workMenus" :key="item.path" type="button" class="menu-row" @click="go(item.path)">
          <span class="menu-index">{{ item.index }}</span>
          <span class="menu-copy"><strong>{{ item.title }}</strong><small>{{ item.desc }}</small></span>
          <span class="menu-arrow" aria-hidden="true">↗</span>
        </button>
      </section>
    </div>

    <section v-if="auth.isAdmin" class="admin-section" aria-labelledby="admin-title">
      <div class="admin-heading"><div><span>管理空间</span><h2 id="admin-title">管理工具</h2></div><p>数据、日历和系统配置</p></div>
      <div class="admin-grid">
        <button v-for="item in adminMenus" :key="item.path" type="button" class="admin-row" @click="go(item.path)">
          <span class="admin-index">{{ item.index }}</span>
          <span class="admin-copy"><strong>{{ item.title }}</strong><small>{{ item.desc }}</small></span>
          <span class="menu-arrow" aria-hidden="true">↗</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();
const todayLabel = computed(() => new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date()));

const workMenus = [
  { path: '/reports', index: '01', title: '报工记录', desc: '查看工时与审批状态' },
  { path: '/projects', index: '02', title: '项目管理', desc: '浏览项目与执行进度' },
  { path: '/approvals', index: '03', title: '审批管理', desc: '处理待审批报工' },
];
const adminMenus = [
  { path: '/stats', index: 'A', title: '报工统计', desc: '查看工时数据' },
  { path: '/calendar', index: 'B', title: '日历配置', desc: '维护节假日与调休' },
  { path: '/settings', index: 'C', title: '系统设置', desc: '管理成员与规则' },
];

function go(path: string) { router.push(path); }
</script>

<style scoped>
.home {
  position: relative;
  isolation: isolate;
  width: min(100%, 1480px);
  margin: 0 auto;
  padding: 18px 0 48px;
}
.ambient-bg {
  position: fixed;
  inset: 52px 0 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(135deg, #f2f6fc 0%, #f6f7fb 48%, #f0f8f6 100%);
}
.home-heading,.workspace-grid,.admin-section { position: relative; z-index: 1; }
.ambient-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  opacity: .42;
  background-image: radial-gradient(#7899b633 1px, transparent 1px);
  background-size: 34px 34px;
  mask-image: linear-gradient(to bottom, transparent, #000 28%, #000 80%, transparent);
}
.ambient-orb {
  position: absolute;
  display: block;
  border-radius: 50%;
  filter: blur(55px);
  animation: ambient-drift 18s ease-in-out infinite alternate;
}
.orb-blue {
  top: 3%;
  left: -10%;
  width: 38vw;
  height: 38vw;
  background: #8fc4ff55;
}
.orb-mint {
  top: 22%;
  right: -9%;
  width: 36vw;
  height: 36vw;
  background: #8be1cb55;
  animation-delay: -8s;
  animation-duration: 23s;
}
.orb-lilac {
  bottom: -23%;
  left: 32%;
  width: 34vw;
  height: 34vw;
  background: #c1b9f455;
  animation-delay: -13s;
  animation-duration: 26s;
}
@keyframes ambient-drift {
  from { transform: translate3d(-3%, -5%, 0) scale(.94); }
  to { transform: translate3d(8%, 7%, 0) scale(1.12); }
}
.home-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}
.eyebrow {
  color: #64819a;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: .04em;
}
.eyebrow span { margin: 0 7px; color: #b5c2cc; }
.home-heading h1 {
  margin: 11px 0 5px;
  color: #182c40;
  font-size: clamp(27px, 3vw, 37px);
  font-weight: 700;
  letter-spacing: -.035em;
}
.home-heading p { margin: 0; color: #8797a5; font-size: 14px; }
.heading-mark { padding-bottom: 4px; color: #a2b0bb; font-size: 10px; font-weight: 700; letter-spacing: .18em; }

.workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(350px, 1fr);
  gap: 18px;
}
.feature-panel {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  min-height: 264px;
  padding: 30px 34px;
  border: 1px solid #d5e6f4;
  border-radius: 18px;
  background: linear-gradient(120deg, #eaf4fe, #f5f9fc 72%);
}
.feature-panel::after {
  content: '';
  position: absolute;
  right: -80px;
  bottom: -190px;
  width: 370px;
  height: 370px;
  border: 1px solid rgba(40, 112, 171, .12);
  border-radius: 50%;
  box-shadow: 0 0 0 55px rgba(40, 112, 171, .035), 0 0 0 110px rgba(40, 112, 171, .025);
  pointer-events: none;
}
.feature-text,.feature-action { position: relative; z-index: 1; }
.feature-kicker { color: #2a6a9c; font-size: 12px; font-weight: 700; }
.feature-panel h2 {
  margin: 15px 0 7px;
  color: #173b5b;
  font-size: clamp(23px, 2.4vw, 32px);
  font-weight: 700;
  letter-spacing: -.035em;
}
.feature-panel p { margin: 0; color: #6f8ba0; font-size: 13px; }
.feature-action {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  min-width: 148px;
  padding: 11px 16px;
  border: 1px solid #0066cc;
  border-radius: 9px;
  background: #0066cc;
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background .18s, transform .18s;
}
.feature-action:hover { background: #0058b0; transform: translateY(-1px); }
.feature-action span { font-size: 17px; font-weight: 400; }

.work-panel {
  min-width: 0;
  padding: 20px 24px 12px;
  border: 1px solid #e3e8ec;
  border-radius: 18px;
  background: #fff;
}
.panel-heading,.admin-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 15px;
}
.panel-heading { margin-bottom: 9px; }
.panel-heading h2,.admin-heading h2 { margin: 0; color: #243b50; font-size: 18px; font-weight: 700; }
.panel-heading > span,.admin-heading p { margin: 0; color: #99a8b4; font-size: 11px; }
.menu-row {
  display: grid;
  grid-template-columns: 38px minmax(0,1fr) 20px;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 61px;
  padding: 10px 2px;
  border: 0;
  border-bottom: 1px solid #edf1f3;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.menu-row:last-child { border-bottom: 0; }
.menu-row:hover .menu-copy strong,.admin-row:hover .admin-copy strong { color: #0066cc; }
.menu-index {
  display: grid;
  place-items: center;
  width: 31px;
  height: 31px;
  border-radius: 8px;
  background: #f0f5f9;
  color: #5a7b97;
  font-size: 11px;
  font-weight: 700;
}
.menu-copy,.admin-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.menu-copy strong,.admin-copy strong { color: #263b4f; font-size: 13px; transition: color .18s; }
.menu-copy small,.admin-copy small {
  overflow: hidden;
  color: #96a4af;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.menu-arrow { color: #9aabb8; font-size: 17px; text-align: right; }

.admin-section { margin-top: 35px; }
.admin-heading { margin-bottom: 14px; }
.admin-heading span { display: block; margin-bottom: 5px; color: #7890a4; font-size: 11px; font-weight: 700; }
.admin-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 13px; }
.admin-row {
  display: grid;
  grid-template-columns: 35px minmax(0,1fr) 20px;
  align-items: center;
  gap: 9px;
  min-height: 74px;
  padding: 15px 17px;
  border: 1px solid #e3e8ec;
  border-radius: 13px;
  background: #fff;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color .18s, box-shadow .18s;
}
.admin-row:hover { border-color: #bbd1e2; box-shadow: 0 7px 18px #1a35490d; }
.admin-index {
  display: grid;
  place-items: center;
  width: 31px;
  height: 31px;
  border-radius: 8px;
  background: #f1f4f6;
  color: #71889c;
  font-size: 11px;
  font-weight: 700;
}
.home button:focus-visible { outline: 3px solid #66a9df; outline-offset: 3px; }
@media (max-width: 900px) {
  .workspace-grid { grid-template-columns: 1fr; }
  .feature-panel { min-height: 190px; }
  .admin-grid { gap: 9px; }
}
@media (max-width: 720px) {
  .home { padding: 2px 0 34px; }
  .ambient-bg { background: linear-gradient(155deg, #f2f6fc, #f6f8fa 58%, #f0f8f6); }
  .ambient-orb { filter: blur(38px); }
  .orb-blue { top: 3%; left: -34%; width: 95vw; height: 95vw; }
  .orb-mint { top: 44%; right: -38%; width: 92vw; height: 92vw; }
  .orb-lilac { bottom: -10%; left: -15%; width: 80vw; height: 80vw; }
  .home-heading { margin-bottom: 20px; }
  .home-heading h1 { margin: 8px 0 3px; font-size: 26px; }
  .home-heading p { font-size: 12px; }
  .heading-mark { display: none; }
  .workspace-grid { gap: 12px; }
  .feature-panel { min-height: 0; padding: 20px; border-radius: 14px; }
  .feature-panel::after { right: -185px; bottom: -260px; }
  .feature-panel h2 { margin: 7px 0 4px; font-size: 20px; }
  .feature-panel p { font-size: 12px; }
  .feature-action { margin-top: 16px; }
  .work-panel { padding: 17px 17px 7px; border-radius: 14px; }
  .menu-row { min-height: 56px; }
  .admin-section { margin-top: 25px; }
  .admin-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .admin-row { min-height: 65px; padding: 11px; grid-template-columns: 31px minmax(0,1fr); }
  .admin-row .menu-arrow,.admin-copy small { display: none; }
  .admin-heading p { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ambient-orb { animation: none; }
}
</style>
