<template>
    <div class="detail-page">

      <!-- Header -->
      <div class="detail-header">
        <div class="detail-header-left">
          <a class="text-body-m detail-back-link" @click="goBack">&lt;</a>
          <span class="text-body-s detail-meta-link" @click="goBack">Calendar</span>
        </div>
      </div>

      <!-- Loading state -->
      <div v-if="pageLoading" class="detail-loading">
        <Spinner />
      </div>

      <!-- Not found state -->
      <div v-else-if="notFound" class="detail-not-found">
        <EmptyState
            :icon="RecurringIcon"
            title="This recurring template is no longer here"
            text="It may have been deleted."
            buttonText="Go to Calendar"
            @action="goToCalendar"
        />
      </div>

      <!-- Content -->
      <div v-else ref="detailBodyRef" class="detail-body auto-scrollbar" :class="{ scrolling: bodyScrolling }">

        <!-- Title area -->
        <div class="detail-title-area">
          <RecurringIcon class="detail-type-icon" />
          <div class="detail-title-wrapper">
            <div v-if="savingField === 'title'" class="detail-section-overlay">
              <Spinner />
            </div>
            <h2
                class="text-h2 detail-title"
                :class="{ 'detail-title--hidden': editingField === 'title' }"
                @click="startEdit('title', template.title)"
            >{{ editingField === 'title' ? (editTitle || ' ') : template.title }}</h2>
            <textarea
                v-if="editingField === 'title'"
                ref="titleInput"
                v-model="editTitle"
                class="text-h2 detail-title-input"
                :disabled="savingField === 'title'"
                @keydown.enter.prevent="saveField('title')"
                @keyup.esc="cancelEdit"
                @blur="saveField('title')"
                @input="autoResizeTitle"
                rows="1"
            ></textarea>
          </div>
        </div>

        <!-- Active instance badge -->
        <div v-if="template.active_instance_id" class="text-body-s detail-instance-badge" @click="goToInstance">
          <ActionIcon class="detail-instance-badge__icon" />
          <span>Active instance</span>
        </div>

        <!-- Action buttons -->
        <div class="detail-actions">
          <Btn
              v-if="!template.active_instance_id"
              variant="primary"
              size="sm"
              :loading="actionLoading === 'spawn'"
              @click="onSpawn"
          >
            Spawn next
          </Btn>
          <Btn
              v-if="template.active_instance_id"
              variant="ghost-danger"
              size="sm"
              :loading="actionLoading === 'instance'"
              @click="onDeleteInstance"
          >
            Delete instance
          </Btn>
          <Btn
              variant="ghost-danger"
              size="sm"
              :loading="actionLoading === 'delete'"
              @click="onDelete"
          >
            Trash
          </Btn>
        </div>

        <!-- Description area -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Description</label>
          <div class="detail-section-wrapper">
              <p
                  v-if="editingField !== 'description'"
                  class="text-body-m detail-section-content"
                  :class="{ 'detail-section-content--empty': !template.description }"
                  @click="startEdit('description', template.description || '')"
              >{{ template.description || 'Add a description...' }}</p>
              <textarea
                  v-else
                  ref="descriptionInput"
                  v-model="editValue"
                  class="text-body-m detail-section-textarea"
                  :disabled="savingField === 'description'"
                  @keyup.esc="cancelEdit"
                  @blur="saveField('description')"
                  rows="1"
              ></textarea>
              <div v-if="editingField === 'description'" class="detail-section-actions">
                <Btn variant="primary" size="sm" :disabled="savingField === 'description'" :loading="savingField === 'description'" @mousedown.prevent @click="saveField('description')">Save</Btn>
                <Btn variant="secondary" size="sm" :disabled="savingField === 'description'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
              </div>
          </div>
        </div>

        <!-- Recurrence rule -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Recurrence</label>
          <div class="detail-section-wrapper">
            <RecurrenceInput
                :model-value="template.recurrence_rule || ''"
                :disabled="savingField === 'recurrence'"
                @update:model-value="onRecurrenceChanged"
            />
          </div>
        </div>

        <!-- Timing mode -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Timing</label>
          <div class="detail-section-wrapper">
            <div class="detail-date-type-selector">
              <label class="text-body-m detail-radio">
                <input
                    type="radio"
                    name="date-type"
                    value="scheduled"
                    :checked="dateType === 'scheduled'"
                    :disabled="savingField === 'date_type' || savingField === 'time'"
                    @change="onDateTypeChanged('scheduled')"
                />
                <span>Scheduled for</span>
              </label>
              <label class="text-body-m detail-radio">
                <input
                    type="radio"
                    name="date-type"
                    value="start"
                    :checked="dateType === 'start'"
                    :disabled="savingField === 'date_type' || savingField === 'time'"
                    @change="onDateTypeChanged('start')"
                />
                <span>Start after</span>
              </label>
            </div>
            <p class="text-footnote detail-date-type-hint">
              {{ dateType === 'start'
                ? 'Each instance stays hidden until its date, then appears in Next.'
                : 'Each instance appears on the calendar at the scheduled time.' }}
            </p>
          </div>
        </div>

        <!-- Time of day -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">{{ dateType === 'start' ? 'Start time' : 'Scheduled time' }}</label>
          <div class="detail-section-wrapper">
            <DateTimeInput
                :with-date="false"
                :with-duration="dateType === 'scheduled'"
                :clearable="true"
                :time="dateType === 'start' ? template.start_time : template.scheduled_time"
                @update:time="onTimeChanged"
                :duration="dateType === 'scheduled' ? template.scheduled_duration : null"
                @update:duration="onDurationChanged"
                :disabled="savingField === 'time' || savingField === 'date_type'"
            />
          </div>
        </div>

        <!-- Reminders: every new occurrence gets them (scheduled templates only) -->
        <div v-if="dateType === 'scheduled'" class="detail-section-area" data-testid="recurring-reminders">
          <label class="text-body-s fw-semibold detail-section-label">Reminders</label>
          <p class="text-footnote detail-date-type-hint detail-reminders-caption">Every new occurrence gets these reminders.</p>
          <div class="detail-section-wrapper">
            <p
                v-if="editingField !== 'reminders' && !template.reminders?.length"
                class="text-body-m detail-section-content detail-section-content--empty"
                @click="startRemindersEdit"
            >Add a reminder...</p>
            <p v-else-if="editingField !== 'reminders'" class="text-body-m detail-section-content detail-reminders" @click="startRemindersEdit">
              <span v-for="(r, i) in template.reminders" :key="i" data-testid="recurring-reminder">{{ reminderSummary(r, is12h) }}</span>
            </p>
            <div v-else class="detail-reminders-edit" @keyup.esc="cancelEdit">
              <ReminderInput
                  v-model="editReminders"
                  :all-day="!template.scheduled_time"
                  :disabled="savingField === 'reminders'"
              />
              <div class="detail-section-actions">
                <Btn variant="primary" size="sm" :loading="savingField === 'reminders'" @mousedown.prevent @click="saveReminders">Save</Btn>
                <Btn variant="secondary" size="sm" :disabled="savingField === 'reminders'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
              </div>
            </div>
          </div>
        </div>

        <!-- Tags section -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Tags</label>
          <div class="detail-section-wrapper">
              <div v-if="editingField !== 'tags'" class="detail-tags-display" @click="startTagEdit">
                <span v-if="template.tags && template.tags.length > 0" class="detail-tags-chips">
                  <span v-for="tag in template.tags" :key="tag" class="text-body-s detail-tag-chip">{{ tag }}</span>
                </span>
                <span v-else class="text-body-m detail-section-content detail-section-content--empty">Add tags...</span>
              </div>
              <template v-else>
                <TagInput v-model="editTags" :disabled="savingField === 'tags'" />
                <div class="detail-section-actions">
                  <Btn variant="primary" size="sm" :disabled="savingField === 'tags'" :loading="savingField === 'tags'" @mousedown.prevent @click="saveTags">Save</Btn>
                  <Btn variant="secondary" size="sm" :disabled="savingField === 'tags'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
                </div>
              </template>
          </div>
        </div>

        <!-- Next occurrence (edit mode only) -->
        <div v-if="template.next_occurrence_date" class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Next occurrence</label>
          <div class="detail-section-wrapper">
            <p class="text-body-m detail-section-content detail-section-content--readonly">{{ formatShortDate(template.next_occurrence_date) }}</p>
          </div>
        </div>

        <!-- Metadata (edit mode) -->
        <div class="detail-metadata">
          <span class="detail-metadata-item">
            <span class="text-footnote detail-metadata-label">Created</span>
            <span class="text-footnote detail-metadata-value">{{ formatDate(template.created) }}</span>
          </span>
          <span class="text-footnote detail-metadata-separator">&middot;</span>
          <span class="detail-metadata-item">
            <span class="text-footnote detail-metadata-label">Updated</span>
            <span class="text-footnote detail-metadata-value">{{ formatDate(template.updated) }}</span>
          </span>
        </div>

      </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Btn from '../../components/Btn.vue'
import TagInput from '../../components/TagInput.vue'
import RecurrenceInput from '../../components/RecurrenceInput.vue'
import DateTimeInput from '../../components/DateTimeInput.vue'
import ReminderInput from '../../components/ReminderInput.vue'
import RecurringIcon from '../../assets/RecurringIcon.vue'
import ActionIcon from '../../assets/ActionIcon.vue'
import { recurringModel } from '../../scripts/models/recurringModel.js'
import { usePlacePart } from '../../scripts/models/assistantPlace.js'
import { errorModel } from '../../scripts/core/errorModel.js'
import { confirmModel } from '../../scripts/core/confirmModel.js'
import { tagModel } from '../../scripts/models/tagModel.js'
import { shortcutModel } from '../../scripts/core/shortcutModel.js'
import { useAutoGrow } from '../../scripts/core/useAutoGrow.js'
import { formatShortDate } from '../../scripts/core/dateUtils.js'
import { reminderSummary, toWriteReminders } from '../../scripts/core/reminders.js'
import { settingsModel } from '../../scripts/models/settingsModel.js'
import Spinner from '../../components/Spinner.vue'
import EmptyState from '../../components/EmptyState.vue'
import { onLivePacket } from '../../scripts/core/liveClient.js'
import { useAutoHideScrollbar } from '../../scripts/core/useAutoHideScrollbar.js'

const route = useRoute()
const router = useRouter()
const toaster = errorModel()
const confirm = confirmModel()
// The template or instance a confirm is open for; the confirm closes when that one leaves (live)
let dialogItemId = null
const tagMdl = tagModel()

const {
  getRecurring,
  updateRecurring,
  deleteRecurring: deleteRecurringFn,
  spawnRecurring,
  deleteRecurringInstance,
} = recurringModel()

const template = ref({})
const notFound = ref(false)
usePlacePart(() => notFound.value ? { hidden: true }
    : { item: { type: 'recurring', id: route.params.id, title: template.value.id === route.params.id ? template.value.title : undefined } })
const pageLoading = ref(true)
const editingField = ref(null)
const editValue = ref('')
const savingField = ref(null)
const titleInput = ref(null)
const descriptionInput = ref(null)
useAutoGrow(descriptionInput)
const actionLoading = ref(null)
const editTags = ref([])
const editTitle = ref('')
const editReminders = ref([])
const settings = settingsModel()
const is12h = computed(() => settings.getCalendarSettings().timeFormat === '12h')
const detailBodyRef = ref(null)

const dateType = computed(() => template.value.date_type || 'scheduled')

// Command palette "This item" — mirrors the action buttons below the title
const itemCommands = computed(() => {
  if (pageLoading.value || notFound.value) return []
  return [
    template.value.active_instance_id
        ? { label: 'Delete instance', run: onDeleteInstance }
        : { label: 'Spawn next', run: onSpawn },
    { label: 'Trash', run: onDelete },
  ]
})
shortcutModel().registerItemCommands(itemCommands)

const { scrolling: bodyScrolling } = useAutoHideScrollbar(detailBodyRef)

async function loadTemplate() {
  const data = await getRecurring(route.params.id)
  template.value = { ...data }
}
// Its own changes, or its instance's (the active instance changes with them); fields in edit keep their own values
onLivePacket((changes) => {
  if (pageLoading.value || notFound.value) return
  if (changes && !changes.some(c => (c.entity === 'recurring' && String(c.id) === String(route.params.id)) || c.entity === 'action')) return
  loadTemplate().then(() => {
    if (dialogItemId && dialogItemId !== template.value.id && dialogItemId !== template.value.active_instance_id) confirm.close()
  }).catch((err) => {
    if (err?.status !== 404) return
    if (dialogItemId) confirm.close()
    notFound.value = true
  })
})

onMounted(async () => {
  try {
    await loadTemplate()
  } catch (err) {
    if (err?.status === 404) {
      notFound.value = true
    } else {
      toaster.push('Failed to load recurring template')
      router.push({ name: 'calendar' })
    }
  } finally {
    pageLoading.value = false
  }
})

function goBack() {
  router.push({ name: 'calendar' })
}

function goToCalendar() {
  router.push({ name: 'calendar' })
}

function goToInstance() {
  if (!template.value.active_instance_id) return
  router.push({
    name: 'action-detail',
    params: { id: template.value.active_instance_id },
    query: { from: 'recurring', recurring_id: template.value.id }
  })
}

function startEdit(field, value) {
  if (savingField.value) return
  editingField.value = field
  editValue.value = value
  if (field === 'title') editTitle.value = value
  nextTick(() => {
    if (field === 'title' && titleInput.value) {
      autoResizeTitle()
      titleInput.value.focus()
      titleInput.value.select()
    } else if (field === 'description' && descriptionInput.value) {
      descriptionInput.value.focus()
    }
  })
}

function cancelEdit() {
  editingField.value = null
  editValue.value = ''
  editTitle.value = ''
}

function autoResizeTitle() {
  if (titleInput.value) {
    titleInput.value.style.height = '0'
    titleInput.value.style.height = Math.max(44, titleInput.value.scrollHeight) + 'px'
  }
}

async function saveField(field) {
  if (editingField.value !== field) return
  if (savingField.value) return

  const newValue = field === 'title' ? editTitle.value.trim() : editValue.value.trim()

  if (field === 'title' && (!newValue || newValue === template.value.title)) {
    editingField.value = null
    return
  }

  if (field === 'description' && newValue === (template.value.description || '')) {
    editingField.value = null
    return
  }

  const oldValue = template.value[field]
  template.value[field] = newValue
  savingField.value = field

  try {
    await updateRecurring(template.value.id, { [field]: newValue })
    editingField.value = null
  } catch {
    template.value[field] = oldValue
    toaster.push('Failed to save changes')
  } finally {
    savingField.value = null
  }
}

function startTagEdit() {
  if (savingField.value) return
  editingField.value = 'tags'
  editTags.value = [...(template.value.tags || [])]
}

async function saveTags() {
  if (editingField.value !== 'tags' || savingField.value) return

  const newTags = [...editTags.value]
  const oldTags = template.value.tags || []

  if (JSON.stringify(newTags) === JSON.stringify(oldTags)) {
    editingField.value = null
    return
  }

  template.value.tags = newTags
  savingField.value = 'tags'

  try {
    await updateRecurring(template.value.id, { tags: newTags })
    tagMdl.addToCache(newTags)
    editingField.value = null
  } catch {
    template.value.tags = oldTags
    toaster.push('Failed to save tags')
  } finally {
    savingField.value = null
  }
}

function startRemindersEdit() {
  if (savingField.value) return
  editingField.value = 'reminders'
  editReminders.value = (template.value.reminders || []).map(r => ({ ...r }))
}

async function saveReminders() {
  if (editingField.value !== 'reminders' || savingField.value) return
  savingField.value = 'reminders'
  try {
    await updateRecurring(template.value.id, { reminders: toWriteReminders(editReminders.value) })
    await loadTemplate()
    editingField.value = null
  } catch (err) {
    toaster.push(err?.fromServer ? err.message : 'Couldn\'t save your reminders. Check your connection and try again.')
  } finally {
    savingField.value = null
  }
}

async function onRecurrenceChanged(newRule) {
  // Skip no-op saves (e.g. choosing "Until date" before a date is set re-emits the same rule)
  if (newRule === (template.value.recurrence_rule || '')) return

  const oldRule = template.value.recurrence_rule
  template.value.recurrence_rule = newRule
  savingField.value = 'recurrence'

  try {
    await updateRecurring(template.value.id, { recurrence_rule: newRule })
  } catch {
    template.value.recurrence_rule = oldRule
    toaster.push('Failed to save recurrence')
  } finally {
    savingField.value = null
  }
}

async function onDateTypeChanged(newType) {
  if (newType === dateType.value || savingField.value) return

  const old = {
    date_type: template.value.date_type,
    scheduled_time: template.value.scheduled_time,
    scheduled_duration: template.value.scheduled_duration,
    start_time: template.value.start_time,
  }

  template.value.date_type = newType
  // Backend clears the other mode's time fields on switch
  if (newType === 'start') {
    template.value.scheduled_time = null
    template.value.scheduled_duration = null
  } else {
    template.value.start_time = null
  }
  savingField.value = 'date_type'

  try {
    await updateRecurring(template.value.id, { date_type: newType })
    loadTemplate().catch(() => {})
  } catch {
    Object.assign(template.value, old)
    toaster.push('Failed to save timing mode')
  } finally {
    savingField.value = null
  }
}

async function onTimeChanged(time) {
  if (dateType.value === 'start') {
    const oldTime = template.value.start_time
    template.value.start_time = time || null
    savingField.value = 'time'

    try {
      await updateRecurring(template.value.id, { start_time: time || null })
    } catch {
      template.value.start_time = oldTime
      toaster.push('Failed to save time')
    } finally {
      savingField.value = null
    }
    return
  }

  const oldTime = template.value.scheduled_time
  const oldDuration = template.value.scheduled_duration
  template.value.scheduled_time = time || null
  savingField.value = 'time'

  try {
    const patch = { scheduled_time: time || null }
    if (!oldTime && time && !oldDuration) {
      // Adding time for the first time — also set default duration
      patch.scheduled_duration = 30
      template.value.scheduled_duration = 30
    } else if (!time) {
      // Clearing time — also clear duration
      patch.scheduled_duration = null
      template.value.scheduled_duration = null
    }
    await updateRecurring(template.value.id, patch)
    loadTemplate().catch(() => {})
  } catch {
    template.value.scheduled_time = oldTime
    template.value.scheduled_duration = oldDuration
    toaster.push('Failed to save time')
  } finally {
    savingField.value = null
  }
}

async function onDurationChanged(duration) {
  const oldDuration = template.value.scheduled_duration
  template.value.scheduled_duration = duration || null
  savingField.value = 'time'

  try {
    await updateRecurring(template.value.id, { scheduled_duration: duration || null })
  } catch {
    template.value.scheduled_duration = oldDuration
    toaster.push('Failed to save duration')
  } finally {
    savingField.value = null
  }
}

async function onSpawn() {
  actionLoading.value = 'spawn'
  try {
    const updated = await spawnRecurring(template.value.id)
    template.value = { ...updated }
    toaster.success('Next instance spawned')
  } catch (err) {
    toaster.push(err.message || 'Failed to spawn instance')
  } finally {
    actionLoading.value = null
  }
}

async function onDeleteInstance() {
  const templateId = template.value.id
  const instanceId = template.value.active_instance_id
  dialogItemId = instanceId
  const confirmed = await confirm.show({
    title: 'Delete Instance',
    message: 'Delete the active task without spawning the next one? Use Spawn next to resume.',
    confirmText: 'Delete',
    cancelText: 'Cancel'
  })
  dialogItemId = null
  if (!confirmed || template.value?.id !== templateId || template.value.active_instance_id !== instanceId) return

  actionLoading.value = 'instance'
  try {
    const updated = await deleteRecurringInstance(templateId)
    template.value = { ...updated }
    toaster.success('Instance deleted')
  } catch (err) {
    toaster.push(err.message || 'Failed to delete instance')
  } finally {
    actionLoading.value = null
  }
}

async function onDelete() {
  const templateId = template.value.id
  const hasInstance = !!template.value.active_instance_id

  let deleteInstance = false
  dialogItemId = templateId
  if (hasInstance) {
    const choice = await confirm.show({
      title: 'Delete Template',
      message: `Delete "${template.value.title}"? Its active task can be deleted too, or kept as a standalone task.`,
      confirmText: 'Delete task too',
      cancelText: 'Cancel',
      altText: 'Keep task'
    })
    dialogItemId = null
    if (!choice || template.value?.id !== templateId) return
    deleteInstance = choice === true
  } else {
    const confirmed = await confirm.show({
      title: 'Delete Template',
      message: `Are you sure you want to delete "${template.value.title}"?`,
      confirmText: 'Delete',
      cancelText: 'Cancel'
    })
    dialogItemId = null
    if (!confirmed || template.value?.id !== templateId) return
  }

  actionLoading.value = 'delete'
  try {
    await deleteRecurringFn(templateId, deleteInstance)
    toaster.success(`"${template.value.title}" deleted`)
    router.push({ name: 'calendar' })
  } catch (err) {
    toaster.push(err.message || 'Failed to delete template')
  } finally {
    actionLoading.value = null
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '\u2014'
  return new Date(dateStr).toLocaleString()
}
</script>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.detail-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--color-border-light);
}

.detail-header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.detail-back-link {
  color: var(--color-link-text);
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}

.detail-back-link:hover {
  background: var(--color-bg-secondary);
  color: var(--color-link-hover);
}

.detail-meta-link {
  color: var(--color-link-text);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.detail-meta-link:hover {
  color: var(--color-link-hover);
  text-decoration: underline;
}

.detail-loading {
  display: flex;
  justify-content: center;
  padding: 48px;
}

.detail-not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  flex: 1;
  padding: 64px 24px;
}

.detail-body {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  touch-action: pan-y;
}

/* ── Title area ── */
.detail-title-area {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 24px 24px 0 32px;
  position: relative;
}

.detail-type-icon {
  position: absolute;
  left: 2px;
  width: 18px;
  height: 18px;
  color: var(--color-text-tertiary);
}

.detail-title-wrapper {
  position: relative;
  flex: 1;
  min-width: 0;
}

.detail-section-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--color-overlay-white);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  border-radius: 4px;
}

.detail-title {
  color: var(--color-text-primary);
  margin: 0;
  padding: 5px 0;
  border: 1px solid transparent;
  border-radius: 6px;
  line-height: var(--lh-normal);
  /* Preserve whitespace like the edit textarea does, so wrapping is identical in both modes */
  white-space: pre-wrap;
  word-break: break-word;
  cursor: pointer;
}

.detail-title:hover {
  background: var(--color-bg-secondary);
}

.detail-title--hidden {
  visibility: hidden;
}

.detail-title-input {
  position: absolute;
  top: 0;
  left: -8px;
  right: -8px;
  color: var(--color-text-primary);
  margin: 0;
  padding: 5px 8px;
  border: 1px solid var(--color-input-border);
  border-radius: 6px;
  line-height: var(--lh-normal);
  box-sizing: border-box;
  outline: none;
  background: var(--color-bg-primary);
  resize: none;
  overflow: hidden;
}

.detail-title-input:focus {
  border-color: var(--color-input-border-focus);
  box-shadow: var(--shadow-focus-ring);
}

/* ── Active instance badge ── */
.detail-instance-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  margin: 8px 0 0 32px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  color: var(--color-link-text);
  cursor: pointer;
}

.detail-instance-badge:hover {
  color: var(--color-link-hover);
  border-color: var(--color-text-tertiary);
}

.detail-instance-badge__icon {
  width: 22px;
  height: 22px;
  padding: 4px;
  box-sizing: border-box;
  flex-shrink: 0;
}

/* ── Action buttons ── */
.detail-actions {
  display: flex;
  gap: 8px;
  padding: 16px 24px 16px 32px;
}

/* ── Section areas ── */
.detail-section-area {
  padding: 12px 24px 12px 32px;
  border-bottom: 1px solid var(--color-border-light);
}

.detail-section-label {
  display: block;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.detail-section-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-section-content {
  color: var(--color-text-primary);
  margin: 0;
  cursor: pointer;
  padding: 4px 0;
  border-radius: 4px;
  border: 1px solid transparent;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: var(--lh-relaxed);
  min-height: 32px;
  box-sizing: border-box;
}

.detail-section-content:hover {
  background: var(--color-bg-secondary);
}

.detail-section-content--empty {
  color: var(--color-text-tertiary);
  font-style: italic;
}

.detail-section-content--readonly {
  cursor: default;
}

.detail-section-content--readonly:hover {
  background: transparent;
}

.detail-section-textarea {
  color: var(--color-text-primary);
  border: 1px solid var(--color-input-border);
  border-radius: 4px;
  padding: 4px 8px;
  margin-left: -8px;
  margin-right: -8px;
  outline: none;
  resize: none;
  background: var(--color-bg-primary);
  box-sizing: border-box;
  line-height: var(--lh-relaxed);
  min-height: 32px;
  field-sizing: content;
}

.detail-section-textarea:focus {
  border-color: var(--color-input-border-focus);
  box-shadow: var(--shadow-focus-ring);
}

.detail-section-actions {
  display: flex;
  gap: 8px;
}

/* ── Timing mode selector ── */
.detail-date-type-selector {
  display: flex;
  gap: 16px;
}

.detail-radio {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-primary);
  cursor: pointer;
}

.detail-radio input {
  margin: 0;
  cursor: pointer;
}

.detail-date-type-hint {
  color: var(--color-text-tertiary);
  margin: 0;
}

/* ── Reminders section ── */
.detail-reminders-caption {
  margin-bottom: 4px;
}

.detail-reminders {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-reminders-edit {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* ── Tags section ── */
.detail-tags-display {
  cursor: pointer;
  padding: 4px 0;
  border-radius: 4px;
  min-height: 32px;
  display: flex;
  align-items: center;
}

.detail-tags-display:hover {
  background: var(--color-bg-secondary);
}

.detail-tags-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.detail-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 10px;
  background: var(--color-bg-accent-light);
  border: none;
  border-radius: 9999px;
  color: var(--color-action);
  white-space: nowrap;
  line-height: 1.3;
}

/* ── Metadata section ── */
.detail-metadata {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 16px 24px 24px 32px;
  margin-top: 8px;
}

.detail-metadata-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.detail-metadata-label {
  color: var(--color-text-tertiary);
}

.detail-metadata-value {
  color: var(--color-text-secondary);
}

.detail-metadata-separator {
  color: var(--color-text-tertiary);
}


/* ── Responsive ── */
@media (max-width: 768px) {
  .detail-header {
    padding: 8px 12px;
  }

  .detail-title-area {
    padding: 16px 16px 0 32px;
  }

  .detail-actions {
    padding: 12px 16px 12px 32px;
  }

  .detail-section-area {
    padding: 12px 16px 12px 32px;
  }

  .detail-metadata {
    padding: 12px 16px 16px 32px;
  }

  .detail-date-type-selector {
    flex-direction: column;
    gap: 8px;
  }
}
</style>
