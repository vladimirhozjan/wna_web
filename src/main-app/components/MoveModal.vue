<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="move.state.visible" class="overlay" @click.self="move.close">
        <div class="dialog" @keyup.esc="move.close">
          <h3 class="text-h3 title">{{ move.state.title }}</h3>

          <!-- Schedule Modal -->
          <template v-if="move.state.type === 'schedule'">
            <div class="form-group" @keyup.enter="onConfirm">
              <DateTimeInput
                  ref="dateTimeInput"
                  :date="move.state.date"
                  @update:date="move.state.date = $event"
                  :time="move.state.time"
                  @update:time="move.state.time = $event"
                  :duration="move.state.duration"
                  @update:duration="move.state.duration = $event"
                  :with-duration="true"
                  :clearable="true"
              />
            </div>
            <div class="form-group reminders-group" data-testid="schedule-reminders">
              <label class="text-body-s fw-semibold reminders-label">Reminders</label>
              <ReminderInput
                  :model-value="reminders.lines.value"
                  :all-day="!move.state.time"
                  :date="move.state.date"
                  :time="move.state.time"
                  @update:model-value="reminders.edit"
              />
            </div>
          </template>

          <!-- Waiting For Modal -->
          <template v-else-if="move.state.type === 'waiting'">
            <div class="form-group">
              <ConnectionPicker
                  ref="waitingInput"
                  :model-value="move.state.waitingDelegate"
                  @update:model-value="onPick"
                  @enter="onConfirm"
              />
            </div>
          </template>

          <!-- Outcome Modal -->
          <template v-else-if="move.state.type === 'outcome'">
            <p class="text-footnote color-text-secondary outcome-helper">{{ OUTCOME_HELPER }}</p>
            <div class="form-group">
              <textarea
                  ref="outcomeInput"
                  v-model="move.state.outcome"
                  class="text-body-m input input--textarea"
                  placeholder="e.g. New website live, so clients can book online"
                  rows="3"
              ></textarea>
            </div>
          </template>

          <div class="actions">
            <Btn variant="secondary" size="sm" @click="move.close">
              Cancel
            </Btn>
            <Btn
                variant="primary"
                size="sm"
                @click="onConfirm"
                :disabled="!isValid"
            >
              {{ confirmText }}
            </Btn>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { moveModel } from '../scripts/models/moveModel.js'
import Btn from './Btn.vue'
import DateTimeInput from './DateTimeInput.vue'
import ConnectionPicker from './ConnectionPicker.vue'
import ReminderInput from './ReminderInput.vue'
import { OUTCOME_HELPER } from '../scripts/core/textUtils.js'
import { useReminderDraft } from '../scripts/core/useReminderDraft.js'

const move = moveModel()
const dateTimeInput = ref(null)
const waitingInput = ref(null)
const outcomeInput = ref(null)
const reminders = useReminderDraft(() => !move.state.time)

const isValid = computed(() => {
  if (move.state.type === 'schedule') {
    return !!move.state.date
  }
  if (move.state.type === 'waiting') {
    const v = move.state.waitingDelegate
    if (!v) return false
    if (v.kind === 'connection') return !!v.userId && !!v.email
    if (v.kind === 'text') return !!v.value.trim()
    return false
  }
  if (move.state.type === 'outcome') {
    return !!move.state.outcome.trim()
  }
  return false
})

function onPick(value) {
  move.state.waitingDelegate = value
  if (!value) move.state.waitingFor = ''
  else if (value.kind === 'connection') move.state.waitingFor = value.label || value.email
  else move.state.waitingFor = value.value
}

const confirmText = computed(() => {
  if (move.state.type === 'schedule') return 'Schedule'
  if (move.state.type === 'waiting') return 'Save'
  if (move.state.type === 'outcome') return 'Create Project'
  return 'Confirm'
})

function onConfirm() {
  if (!isValid.value) return
  if (move.state.type === 'schedule') move.state.reminders = reminders.submitValue()
  if (move.state.onConfirm) move.state.onConfirm()
}

watch(() => move.state.visible, (visible) => {
  if (visible) {
    if (move.state.type === 'schedule') reminders.reset()
    nextTick(() => {
      if (move.state.type === 'schedule' && dateTimeInput.value) {
        dateTimeInput.value.focus()
      } else if (move.state.type === 'waiting' && waitingInput.value) {
        waitingInput.value.focus()
      } else if (move.state.type === 'outcome' && outcomeInput.value) {
        outcomeInput.value.focus()
      }
    })
  }
})
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: var(--color-overlay);
  display: flex;
  align-items: flex-start;
  padding: 16px 0 48px;
  justify-content: center;
  overflow-y: auto;
  z-index: 99998;
}

/* Auto margins centre it and still let a dialog taller than the screen scroll from its top */
.dialog {
  margin: auto;
  background: var(--color-bg-primary);
  border-radius: 12px;
  padding: 24px;
  min-width: 320px;
  max-width: 600px;
  box-shadow: var(--shadow-modal);
}

.title {
  margin: 0 0 16px;
  color: var(--color-text-primary);
}

.form-group {
  margin-bottom: 16px;
}

.reminders-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reminders-label {
  color: var(--color-text-primary);
}

.outcome-helper {
  margin: -8px 0 12px;
}

@media (max-width: 768px) {
  .form-group :deep(.dti) {
    flex-direction: column;
    align-items: stretch;
  }

  .form-group :deep(.dur),
  .form-group :deep(.dur-field) {
    width: 100%;
    box-sizing: border-box;
  }
}

.input {
  width: 100%;
  color: var(--color-text-primary);
  padding: 10px 12px;
  border: 1px solid var(--color-input-border);
  border-radius: 6px;
  background: var(--color-bg-primary);
  box-sizing: border-box;
}

.input:focus {
  outline: none;
  border-color: var(--color-input-border-focus);
  box-shadow: var(--shadow-focus-ring);
}

.input--textarea {
  resize: vertical;
  min-height: 80px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
