<script setup lang="ts">
import { computed, ref } from 'vue'
import { exportHandoff } from '../core/exports'
import { allocationFor, cohortOf } from '../domain/allocation'
import { meta, rowTime } from '../core/workspace'
import { useWorkspace, workspace } from '../store'
import ResultPanel from '../components/ResultPanel.vue'
import SectionHead from '../components/SectionHead.vue'
import type { RodStatus } from '../domain/allocation'

const app = useWorkspace()
const selected = ref('')
const note = ref('')
const error = ref('')
const run = computed(() => app.state.runs.find(row => row.id === selected.value) ?? app.state.runs[0])
const signed = computed(() => app.state.handoffs.find(item => item.runId === run.value?.id))
const signedIds = computed(() => new Set(app.state.handoffs.map(item => item.runId)))
const listed = computed(() => app.state.runs.slice(0, 40))
const cohortSize = computed(() => run.value ? cohortOf(run.value, app.state.runs).length : 0)
const allocation = computed(() => run.value ? allocationFor(run.value, app.state.runs, app.state.items) : [])
const statusText: Record<RodStatus, string> = { issue: '发放', cede: '让用', stop: '停发' }
const statusTone: Record<RodStatus, 'good' | 'neutral' | 'warn'> = { issue: 'good', cede: 'neutral', stop: 'warn' }
function choose(id: string) {
  selected.value = id
  note.value = ''
  error.value = ''
}
</script>

<template>
  <main>
    <SectionHead :title="meta.modules[3]" hint="检查输入快照和演算结论，签发并导出交接凭证。" />
    <div v-if="run" class="work-grid">
      <div class="result-stack">
        <section class="panel"><h2>演算历史</h2><div class="run-list">
          <button v-for="row in listed" :key="row.id" class="run-choice" :aria-pressed="run.id === row.id" @click="choose(row.id)">
            <strong>{{ row.scenario }}</strong><small>{{ rowTime(row.at) }} · {{ row.inputs.length }} 条输入 · {{ signedIds.has(row.id) ? '已签发' : '待签发' }}</small>
          </button>
        </div>
        <p v-if="app.state.runs.length > listed.length" class="list-note">共 {{ app.state.runs.length }} 份演算，仅显示最近 {{ listed.length }} 份。</p>
        </section>
        <section class="panel">
          <div class="actions"><h2>交接凭证</h2><StatusPill :tone="signed ? 'good' : 'neutral'">{{ signed ? '已签发' : '待签发' }}</StatusPill></div>
          <p v-if="signed" class="signed-note">{{ signed.note }}<br /><small>{{ rowTime(signed.at) }}</small></p>
          <label v-else class="field"><span>交接说明</span><textarea v-model="note" rows="3" :disabled="app.state.role !== 'reviewer'" /></label>
          <div class="actions action-row">
            <AppButton v-if="!signed" primary :disabled="app.state.role !== 'reviewer'" @click="error = workspace.sign(run.id, note)">{{ meta.handoff }}</AppButton>
            <AppButton :disabled="!signed || app.state.role === 'reader'" @click="exportHandoff(run, signed)">导出凭证</AppButton>
          </div>
          <p v-if="error" class="feedback" role="alert">{{ error }}</p>
          <p v-if="!signed && app.state.role !== 'reviewer'">请切换到复核员签发。</p>
        </section>
        <section class="panel">
          <div class="actions"><h2>分杆装箱</h2><StatusPill tone="neutral">同日 {{ cohortSize }} 个班</StatusPill></div>
          <p class="list-note">同一上课日的试配单合并分杆，全库每种样杆仅一根。</p>
          <div class="table-scroll alloc-table"><table>
            <thead><tr><th>样杆</th><th>处置</th><th>本班加载挂位</th><th>说明</th></tr></thead>
            <tbody>
              <tr v-for="row in allocation" :key="row.id">
                <td>{{ row.name }}</td>
                <td><StatusPill :tone="statusTone[row.status]">{{ statusText[row.status] }}</StatusPill></td>
                <td>{{ row.position || '—' }}</td>
                <td class="alloc-reason">{{ row.reason }}</td>
              </tr>
            </tbody>
          </table></div>
        </section>
      </div>
      <ResultPanel :result="run.result" />
    </div>
    <section v-else class="empty">暂无结果。<RouterLink class="app-link" to="/workbench">前往{{ meta.modules[2] }}</RouterLink></section>
  </main>
</template>
