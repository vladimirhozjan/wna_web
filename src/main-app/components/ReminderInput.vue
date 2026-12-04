<template>
  <div class="rmd">
    <div v-for="(line, i) in shownLines" :key="i" class="rmd-item" data-testid="reminder-line">
      <div class="rmd-line">
        <Select
            class="rmd-lead"
            block
            :model-value="line ? leadOf(line) : NONE"
            :options="leadOptions"
            title="Reminder"
            :searchable="false"
            :disabled="disabled"
            data-testid="reminder-lead"
            @update:model-value="setLead(i, $event)"
        />
        <div v-if="line" class="rmd-rest">
          <template v-if="allDay">
            <span class="text-body-m rmd-at">at</span>
            <TimeInput
                :model-value="line.at"
                :disabled="disabled"
                data-testid="reminder-at"
                @update:model-value="patch(i, { at: $event })"
            />
          </template>
          <Select
              class="rmd-channel"
              block
              :model-value="line.channel"
              :options="CHANNEL_OPTIONS"
              title="Send as"
              :searchable="false"
              :disabled="disabled"
              data-testid="reminder-channel"
              @update:model-value="patch(i, { channel: $event })"
          />
        </div>
        <Btn
            v-if="!single"
            variant="icon"
            size="sm"
            class="rmd-remove"
            title="Remove reminder"
            aria-label="Remove reminder"
            :disabled="disabled"
            data-testid="reminder-remove"
            @click="remove(i)"
        ><CloseIcon width="12" height="12" /></Btn>
      </div>
      <p v-if="line && isPassed(line)" class="text-caption rmd-caption" data-testid="reminder-passed">This moment has passed — it won't be sent.</p>
      <p v-if="i === warningIndex" class="text-body-s rmd-warning" data-testid="reminder-push-warning">
        <AlertWarningIcon class="rmd-warning-icon" width="16" height="16" />
        <span>None of your devices shows notifications yet, so this reminder only appears in the bell. Turn them on in <RouterLink class="rmd-link" :to="{ name: 'settings', query: { section: 'notifications' } }">Settings → Notifications</RouterLink>.</span>
      </p>
    </div>

    <template v-if="!single">
      <Btn
          v-if="lines.length < maxLines"
          variant="ghost"
          size="sm"
          class="rmd-add"
          :disabled="disabled || !limits"
          data-testid="reminder-add"
          @click="add"
      ><PlusIcon class="rmd-add-icon" width="12" height="12" />Add reminder</Btn>
      <p v-else class="text-caption rmd-caption" data-testid="reminder-max">That's the most reminders one action can have.</p>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import Select from './Select.vue'
import TimeInput from './TimeInput.vue'
import Btn from './Btn.vue'
import CloseIcon from '../assets/CloseIcon.vue'
import PlusIcon from '../assets/PlusIcon.vue'
import AlertWarningIcon from '../assets/AlertWarningIcon.vue'
import { authModel } from '../scripts/core/authModel.js'
import { settingsModel } from '../scripts/models/settingsModel.js'
import { CHANNEL_LABELS, leadLabel, leadOf, makeReminder, newReminder, reminderMoment } from '../scripts/core/reminders.js'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  // All-day kind: days before at a time of day; else minutes before the start
  allDay: { type: Boolean, default: false },
  // Settings default: one line whose lead list starts with None, no Add / Remove
  single: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  // The schedule the reminders belong to, for the "moment has passed" caption
  date: { type: String, default: null },
  time: { type: String, default: null },
})

const emit = defineEmits(['update:modelValue'])

const NONE = 'none'
const CHANNEL_OPTIONS = Object.entries(CHANNEL_LABELS).map(([value, label]) => ({ value, label, testid: `reminder-channel-${value}` }))

const auth = authModel()
const settings = settingsModel()

const limits = computed(() => auth.currentUser.value?.reminder_limits || null)
const hasPushDevice = computed(() => auth.currentUser.value?.has_push_device === true)
const maxLines = computed(() => limits.value?.max_per_action ?? 0)

const lines = computed(() => props.modelValue || [])
// Settings shows its one line even when it is None (null)
const shownLines = computed(() => (props.single && !lines.value.length ? [null] : lines.value))

const leadOptions = computed(() => {
  const offered = (props.allDay ? limits.value?.all_day_days_before : limits.value?.timed_minutes_before) || []
  const options = offered.map(lead => ({ value: lead, label: leadLabel(lead, props.allDay), testid: `reminder-lead-${lead}` }))
  return props.single ? [{ value: NONE, label: 'None', testid: 'reminder-lead-none' }, ...options] : options
})

// The push warning sits under the first Notification line, once
const warningIndex = computed(() => (hasPushDevice.value ? -1 : lines.value.findIndex(l => l.channel === 'push')))

// Saved lines carry a status; an edited or new line has none
function isPassed(line) {
  if (line.status) return false
  const moment = reminderMoment(line, props.date, props.time)
  return !!moment && moment <= new Date()
}

function update(list) {
  emit('update:modelValue', list)
}

function patch(i, fields) {
  update(lines.value.map((l, j) => {
    if (j !== i) return l
    const { status, ...rest } = l
    return { ...rest, ...fields }
  }))
}

function setLead(i, lead) {
  if (lead === NONE) return update([])
  const line = lines.value[i]
  if (!line) {
    const fresh = newReminder(props.allDay, null, limits.value, hasPushDevice.value)
    return update([makeReminder(lead, props.allDay, fresh.channel, fresh.at)])
  }
  patch(i, props.allDay ? { days_before: lead } : { minutes_before: lead })
}

function add() {
  update([...lines.value, newReminder(props.allDay, settings.getReminderDefaults(), limits.value, hasPushDevice.value)])
}

function remove(i) {
  update(lines.value.filter((_, j) => j !== i))
}
</script>

<style scoped>
.rmd {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.rmd-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
}

.rmd-line {
  display: flex;
  align-self: flex-start;
  align-items: center;
  gap: 8px;
}

.rmd-lead {
  width: 220px;
}

.rmd-channel {
  width: 150px;
}

.rmd-rest {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rmd-at {
  color: var(--color-text-secondary);
}

.rmd-remove {
  margin-left: auto;
  color: var(--color-text-tertiary);
}

.rmd-caption {
  margin: 0;
  color: var(--color-text-tertiary);
}

.rmd-warning {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  color: var(--color-warning);
}

.rmd-warning-icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.rmd-link {
  color: inherit;
  text-decoration: underline;
}

.rmd-add-icon {
  margin-right: 6px;
}

@media (max-width: 768px) {
  .rmd-line {
    align-self: stretch;
    flex-wrap: wrap;
  }

  .rmd-lead {
    order: 1;
    flex: 1;
    min-width: 0;
  }

  .rmd-lead {
    max-width: 220px;
  }

  .rmd-remove {
    order: 2;
  }

  .rmd-rest {
    order: 3;
    flex-basis: 100%;
  }

  .rmd-rest :deep(.ti) {
    width: auto;
  }

  /* Same width in every host (Settings stretches its column-row selects) */
  .rmd .rmd-line .rmd-rest > .rmd-channel {
    flex: 0 0 150px;
  }
}
</style>
