<template>
    <div class="detail-page">

      <!-- Header -->
      <div class="detail-header">
        <div class="detail-header-left">
          <a class="text-body-m detail-back-link" @click="goBack">&lt;</a>
          <span class="text-body-s detail-meta-link" @click="goBack">{{ backLabel }}</span>
        </div>
        <div v-if="item && !positionLost" class="detail-header-right">
          <div class="detail-nav-buttons">
            <Btn variant="icon" class="detail-nav-btn" title="First" :disabled="navigating || currentPosition <= 0" @click="goFirst"><ChevronsLeftIcon class="detail-nav-icon" /></Btn>
            <Btn variant="icon" class="detail-nav-btn" title="Previous" :disabled="navigating || currentPosition <= 0" @click="goPrev"><TriangleLeftIcon class="detail-nav-icon" /></Btn>
            <span class="text-body-s detail-position">
              <Spinner v-if="navigating" :size="18" class="detail-nav-spinner" />
              {{ currentPosition + 1 }} of {{ totalItems }}
            </span>
            <Btn variant="icon" class="detail-nav-btn" title="Next" :disabled="navigating || currentPosition >= totalItems - 1" @click="goNext"><TriangleRightIcon class="detail-nav-icon" /></Btn>
            <Btn variant="icon" class="detail-nav-btn" title="Last" :disabled="navigating || currentPosition >= totalItems - 1" @click="goLast"><ChevronsRightIcon class="detail-nav-icon" /></Btn>
          </div>
        </div>
      </div>

      <!-- Loading state -->
      <div v-if="pageLoading" class="detail-loading">
        <Spinner />
      </div>

      <!-- Not found state -->
      <div v-else-if="notFound" class="detail-not-found">
        <EmptyState
            :icon="InboxIcon"
            title="This item is no longer here"
            text="It may have been clarified, deleted, or moved to trash."
            buttonText="Go to Inbox"
            @action="goToInbox"
        />
      </div>

      <!-- Content -->
      <div v-else-if="item" ref="detailBodyRef" class="detail-body auto-scrollbar" :class="{ scrolling: bodyScrolling }">

        <!-- Title area -->
        <div class="detail-title-area">
          <component :is="headerIcon" class="detail-type-icon" />
          <div class="detail-title-wrapper">
            <div v-if="savingField === 'title'" class="detail-section-overlay">
              <Spinner />
            </div>
            <h2
                class="text-h2 detail-title"
                :class="{ 'detail-title--hidden': editingField === 'title', 'detail-title--completed': isCompleted }"
                @click="startEdit('title', item.title)"
            >{{ editingField === 'title' ? (editValue || ' ') : item.title }}</h2>
            <textarea
                v-if="editingField === 'title'"
                ref="titleInput"
                v-model="editValue"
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

        <!-- Action buttons -->
        <div class="detail-actions">
          <template v-if="isCompleted">
            <Btn
                variant="primary"
                size="sm"
                :loading="actionLoading === 'undo'"
                @click="onUndo"
            >
              Undo
            </Btn>
          </template>
          <template v-else-if="isSomeday">
            <Btn
                variant="primary"
                size="sm"
                :loading="actionLoading === 'activate'"
                @click="onActivate"
            >
              Activate
            </Btn>
          </template>
          <template v-else>
            <Btn
                variant="primary"
                size="sm"
                @click="openClarify"
            >
              Clarify
            </Btn>
            <Btn
                variant="secondary"
                size="sm"
                :loading="actionLoading === 'done'"
                @click="onMarkDone"
            >
              Done
            </Btn>
          </template>
          <Dropdown v-if="!isCompleted && !isSomeday" v-model="showMoveDialog" title="Move to">
            <template #trigger>
              <Btn
                  variant="secondary"
                  size="sm"
                  :loading="actionLoading === 'move'"
              >
                Move
              </Btn>
            </template>
            <button class="dropdown-item" @click="onMoveTo('action')"><NextIcon class="dropdown-item-icon" /> Next Actions</button>
            <button class="dropdown-item" @click="onMoveTo('today')"><TodayIcon class="dropdown-item-icon" /> Today</button>
            <button class="dropdown-item" @click="onMoveTo('calendar')"><CalendarIcon class="dropdown-item-icon" /> Calendar</button>
            <button class="dropdown-item" @click="onMoveTo('waiting')"><WaitingIcon class="dropdown-item-icon" /> Waiting For</button>
            <button class="dropdown-item" @click="onMoveTo('project')"><ProjectsIcon class="dropdown-item-icon" /> Projects</button>
            <button class="dropdown-item" @click="onMoveTo('someday')"><SomedayIcon class="dropdown-item-icon" /> Someday</button>
            <button class="dropdown-item" @click="onMoveTo('reference')"><ReferenceIcon class="dropdown-item-icon" /> Reference</button>
          </Dropdown>
          <Btn
              v-if="!isCompleted"
              variant="ghost-danger"
              size="sm"
              :loading="actionLoading === 'trash'"
              @click="onTrash"
          >
            Trash
          </Btn>
        </div>

        <!-- Delegated-from section (inbox item received from a delegation) -->
        <div v-if="delegatedFromLabel" class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">From</label>
          <div class="detail-section-wrapper">
            <p v-if="delegatedFromPerson?.name" class="text-body-m detail-section-content">
              {{ delegatedFromPerson.name }}
              <span class="text-body-s detail-person-email">{{ delegatedFromPerson.email }}</span>
            </p>
            <p v-else class="text-body-m detail-section-content">{{ delegatedFromLabel }}</p>
          </div>
        </div>

        <!-- Description area -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Description</label>
          <div class="detail-section-wrapper">
            <p
                v-if="editingField !== 'description'"
                class="text-body-m detail-section-content"
                :class="{ 'detail-section-content--empty': !item.description }"
                @click="startEdit('description', item.description || '')"
            >{{ item.description || 'Add a description...' }}</p>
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
              <Btn
                  variant="primary"
                  size="sm"
                  :disabled="savingField === 'description'"
                  :loading="savingField === 'description'"
                  @mousedown.prevent
                  @click="saveField('description')"
              >Save</Btn>
              <Btn
                  variant="secondary"
                  size="sm"
                  :disabled="savingField === 'description'"
                  @mousedown.prevent
                  @click="cancelEdit"
              >Cancel</Btn>
            </div>
          </div>
        </div>

        <!-- Attachments section -->
        <AttachmentSection v-if="item.id" :entity-type="'stuff'" :item-id="item.id" />

        <!-- Comments section -->
        <CommentSection v-if="item.id" :entity-type="'stuff'" :item-id="item.id" />

        <!-- Metadata section -->
        <div class="detail-metadata">
          <span class="detail-metadata-item">
            <span class="text-footnote detail-metadata-label">Created</span>
            <span class="text-footnote detail-metadata-value">{{ formatDate(item.created) }}</span>
          </span>
          <span class="text-footnote detail-metadata-separator">·</span>
          <span class="detail-metadata-item">
            <span class="text-footnote detail-metadata-label">Updated</span>
            <span class="text-footnote detail-metadata-value">{{ formatDate(item.updated) }}</span>
          </span>
        </div>

      </div>

      <!-- Clarify Slide-over (Desktop) -->
      <Teleport to="body" v-if="showClarify && item && !isMobile">
        <div class="clarify-slideover-overlay" @click="closeClarify">
          <div class="clarify-slideover" @click.stop>
            <ClarifyPanel
                :stuff-item="item"
                mode="modal"
                @done="onClarifyDone"
                @cancel="closeClarify"
            />
          </div>
        </div>
      </Teleport>

      <!-- Clarify Bottom sheet (Mobile) -->
      <Teleport to="body" v-if="showClarify && item && isMobile">
        <BottomSheet :dismissible="clarifyModel().canDismiss()" @close="cancelClarify">
          <ClarifyPanel
              :stuff-item="item"
              mode="sheet"
              @done="onClarifyDone"
              @cancel="closeClarify"
          />
        </BottomSheet>
      </Teleport>

    </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Btn from '../../components/Btn.vue'
import Dropdown from '../../components/Dropdown.vue'
import ClarifyPanel from '../../components/clarify/ClarifyPanel.vue'
import BottomSheet from '../../components/BottomSheet.vue'
import CommentSection from '../../components/CommentSection.vue'
import AttachmentSection from '../../components/AttachmentSection.vue'
import { stuffModel } from '../../scripts/models/stuffModel.js'
import { usePlacePart } from '../../scripts/models/assistantPlace.js'
import { errorModel } from '../../scripts/core/errorModel.js'
import { undoModel } from '../../scripts/core/undoModel.js'
import { clarifyModel } from '../../scripts/models/clarifyModel.js'
import apiClient from '../../scripts/core/apiClient.js'
import { isNotConnection, recipientLabel, refreshConnections, notConnectionCopy } from '../../scripts/core/notConnection.js'
import { statsModel } from '../../scripts/models/statsModel.js'
import { moveModel } from '../../scripts/models/moveModel.js'
import { shortcutModel } from '../../scripts/core/shortcutModel.js'
import InboxIcon from '../../assets/InboxIcon.vue'
import NextIcon from '../../assets/NextIcon.vue'
import TodayIcon from '../../assets/TodayIcon.vue'
import CalendarIcon from '../../assets/CalendarIcon.vue'
import WaitingIcon from '../../assets/WaitingIcon.vue'
import ProjectsIcon from '../../assets/ProjectsIcon.vue'
import SomedayIcon from '../../assets/SomedayIcon.vue'
import ReferenceIcon from '../../assets/ReferenceIcon.vue'
import TriangleLeftIcon from '../../assets/TriangleLeftIcon.vue'
import TriangleRightIcon from '../../assets/TriangleRightIcon.vue'
import ChevronsLeftIcon from '../../assets/ChevronsLeftIcon.vue'
import ChevronsRightIcon from '../../assets/ChevronsRightIcon.vue'
import { useAutoGrow } from '../../scripts/core/useAutoGrow.js'
import Spinner from '../../components/Spinner.vue'
import EmptyState from '../../components/EmptyState.vue'
import { captureIcon } from '../../scripts/core/captureRules.js'
import { liveClient, onLivePacket } from '../../scripts/core/liveClient.js'
import { authModel } from '../../scripts/core/authModel.js'
import { connectionModel } from '../../scripts/models/connectionModel.js'
import { personOf } from '../../scripts/core/person.js'
import { useAutoHideScrollbar } from '../../scripts/core/useAutoHideScrollbar.js'

const route = useRoute()
const router = useRouter()
const toaster = errorModel()
const undo = undoModel()
const mover = moveModel()
// The item a move dialog is open for; the dialog closes when that item leaves (live)
let dialogItemId = null

const {
  error,
  getStuff,
  getStuffByPosition,
  updateStuff,
  trashStuff,
} = stuffModel()

const item = ref(null)
const notFound = ref(false)
usePlacePart(() => notFound.value ? { hidden: true }
    : { item: { type: 'stuff', id: route.params.id, title: item.value?.id === route.params.id ? item.value.title : undefined } })

// Delegated-from label (mirrors MetadataRow.vue resolution order)
const delegatedFromLabel = computed(() =>
    item.value?.delegated_from?.name
    || item.value?.delegated_from_user_email
    || item.value?.delegated_from_user_name
    || ''
)
// The sender's current name while they are still a connection
const delegatedFromPerson = computed(() => personOf(item.value?.delegated_from?.user_id,
    { me: authModel().currentUser.value, connections: connectionModel().connections.value }))
const pageLoading = ref(true)

const headerIcon = computed(() => captureIcon(item.value?.input_type, InboxIcon))
const editingField = ref(null)
const editValue = ref('')
const savingField = ref(null)
const titleInput = ref(null)
const descriptionInput = ref(null)
useAutoGrow(descriptionInput)
const detailBodyRef = ref(null)

const { scrolling: bodyScrolling } = useAutoHideScrollbar(detailBodyRef)

// Clarify state
const showClarify = ref(false)
const isMobile = ref(false)
const actionLoading = ref(null)
const showMoveDialog = ref(false)

// Navigation state
const currentPosition = ref(0)
const totalItems = ref(1)
const navigating = ref(false)
const fromSource = ref(null)
// The open item has left the list it was opened from (changed elsewhere)
const positionLost = ref(false)

// From-source route and label mappings
const FROM_ROUTES = {
  inbox: 'inbox', next: 'next', today: 'today', calendar: 'calendar',
  waiting: 'waiting-for', completed: 'completed', someday: 'someday',
  projects: 'projects', engage: 'engage', overdue: 'overdue',
  reference: 'reference', review: 'review',
}

const FROM_LABELS = {
  inbox: 'Inbox', next: 'Next', today: 'Today', calendar: 'Calendar',
  waiting: 'Waiting For', completed: 'Completed', someday: 'Someday / Maybe',
  projects: 'Projects', engage: 'Dashboard', overdue: 'Overdue',
  reference: 'Reference', review: 'Review', recurring: 'Recurring',
}

// Computed
const isCompleted = computed(() => item.value?.state === 'COMPLETED')
const isSomeday = computed(() => item.value?.state === 'SOMEDAY')
const fromCompleted = computed(() => fromSource.value === 'completed')
const fromSomeday = computed(() => fromSource.value === 'someday')
const fromMixedList = computed(() => fromCompleted.value || fromSomeday.value)
const backLabel = computed(() => {
  if (fromSource.value && FROM_LABELS[fromSource.value]) return FROM_LABELS[fromSource.value]
  if (isCompleted.value) return 'Completed'
  if (isSomeday.value) return 'Someday / Maybe'
  return 'Inbox'
})

// Command palette "This item" — mirrors the action buttons below the title
const itemCommands = computed(() => {
  if (pageLoading.value || notFound.value || !item.value) return []
  if (isCompleted.value) return [{ label: 'Undo', run: onUndo }]
  if (isSomeday.value) return [{ label: 'Activate', run: onActivate }, { label: 'Trash', run: onTrash }]
  return [
    { label: 'Clarify', run: openClarify },
    { label: 'Done', run: onMarkDone },
    { label: 'Move to Next Actions', run: () => onMoveTo('action') },
    { label: 'Move to Today', run: () => onMoveTo('today') },
    { label: 'Move to Calendar', run: () => onMoveTo('calendar') },
    { label: 'Move to Waiting For', run: () => onMoveTo('waiting') },
    { label: 'Move to Projects', run: () => onMoveTo('project') },
    { label: 'Move to Someday', run: () => onMoveTo('someday') },
    { label: 'Move to Reference', run: () => onMoveTo('reference') },
    { label: 'Trash', run: onTrash },
  ]
})
shortcutModel().registerItemCommands(itemCommands)

watch(error, (err) => {
  if (!err) return
  if (err?.status === 404) return
  const msg = typeof err === 'string' ? err : err.message ?? 'Unknown error'
  toaster.push(msg)
})

async function loadItem() {
  const data = await getStuff(route.params.id)
  item.value = { ...data }

  currentPosition.value = Number(route.query.position) || 0
  totalItems.value = Number(route.query.total) || 1
}
undo.registerRefresh(loadItem)

// Silent re-read for a change made elsewhere; a field in edit keeps its own editValue
async function liveReload() {
  const id = route.params.id
  try {
    const data = await apiClient.getStuff(id)
    if (route.params.id !== id || navigating.value) return
    item.value = { ...data }
    await refreshPosition(data)
  } catch (err) {
    if (route.params.id === id && (err?.status === 404 || err?.status === 403)) {
      if (dialogItemId === id) mover.close()
      notFound.value = true
    }
  }
}

async function refreshPosition(data) {
  if (positionLost.value) return
  const getByPosition = positionGetter()
  for (const pos of new Set([currentPosition.value, data.position])) {
    const row = await getByPosition(pos).catch(() => null)
    if (row?.id === data.id) {
      currentPosition.value = row.position
      if (typeof row.total_items === 'number') totalItems.value = row.total_items
      return
    }
  }
  positionLost.value = true
}

// Moves on as after the user's own clarify / complete; an open Clarify starts on the next item
function afterLeft() {
  if (!showClarify.value) return navigateToNextOrPrev()
  clarifyModel().cancel()
  return onClarifyDone()
}

const LIST_ENTITIES = new Set(['stuff', 'action', 'project', 'item'])

onLivePacket((changes) => {
  if (pageLoading.value || notFound.value || !item.value) return
  if (!changes) return liveReload()
  const mine = changes.find(c => c.entity === 'stuff' && c.id === item.value.id)
  if (mine && ['trashed', 'converted', 'completed', 'deleted'].includes(mine.change) && mine.tab === liveClient.tabId) return
  if (mine && ['trashed', 'converted', 'completed'].includes(mine.change)) {
    showMoveDialog.value = false
    if (dialogItemId === mine.id) mover.close()
  }
  if (mine?.change === 'trashed') {
    if (showClarify.value) cancelClarify()
    return afterTrash(mine.actor === authModel().currentUser.value?.id)
  }
  if (mine?.change === 'converted' || mine?.change === 'completed') return afterLeft()
  if (changes.some(c => LIST_ENTITIES.has(c.entity))) liveReload()
})

onMounted(async () => {
  checkMobile()
  window.addEventListener('resize', checkMobile)

  try {
    fromSource.value = route.query.from || null

    await loadItem()
    const data = item.value

    // Opened without list context (direct link, search, notification): look up its place in the inbox
    if (!route.query.total && data.state === 'INBOX') {
      const inInbox = await getStuffByPosition(data.position).catch(() => null)
      if (inInbox?.id === data.id) {
        currentPosition.value = inInbox.position
        totalItems.value = inInbox.total_items
      }
    }

  } catch (err) {
    if (err?.status === 404) {
      notFound.value = true
    } else {
      toaster.push('Failed to load item')
    }
  } finally {
    pageLoading.value = false
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

function checkMobile() {
  isMobile.value = window.innerWidth <= 768
}

function goBack() {
  const mapped = fromSource.value && FROM_ROUTES[fromSource.value]
  if (mapped) {
    router.push({ name: mapped })
  } else if (isCompleted.value) {
    router.push({ name: 'completed' })
  } else if (isSomeday.value) {
    router.push({ name: 'someday' })
  } else {
    router.push({ name: 'inbox' })
  }
}

function goToInbox() {
  router.push({ name: 'inbox' })
}

function startEdit(field, value) {
  if (savingField.value) return
  editingField.value = field
  editValue.value = value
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
  const newValue = editValue.value.trim()

  if (field === 'title' && (!newValue || newValue === item.value.title)) {
    editingField.value = null
    return
  }

  if (field === 'description' && newValue === (item.value.description || '')) {
    editingField.value = null
    return
  }

  const oldValue = item.value[field]
  item.value[field] = newValue
  savingField.value = field

  try {
    await updateStuff(item.value.id, { title: item.value.title, description: item.value.description })
    editingField.value = null
  } catch {
    item.value[field] = oldValue
    toaster.push('Failed to save changes')
    setTimeout(() => {
      if (field === 'title') {
        titleInput.value?.focus()
      } else if (field === 'description') {
        descriptionInput.value?.focus()
      }
    }, 100)
  } finally {
    savingField.value = null
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString()
}

// Navigation functions
function positionGetter() {
  if (fromCompleted.value) return apiClient.getCompletedByPosition
  if (fromSomeday.value) return apiClient.getSomedayByPosition
  return apiClient.getStuffByPosition
}

async function navigateToPosition(position) {
  if (navigating.value) return
  if (position < 0 || position >= totalItems.value) return

  navigating.value = true
  try {
    const data = await positionGetter()(position)

    // Mixed-type lists - redirect if type changed
    if (fromMixedList.value && data.type !== 'STUFF') {
      const query = { position: data.position, total: data.total_items || totalItems.value, from: fromSource.value }
      const name = data.type === 'ACTION' ? 'action-detail' : 'project-detail'
      router.replace({ name, params: { id: data.id }, query })
      return
    }

    item.value = { ...data }
    currentPosition.value = data.position
    if (typeof data.total_items === 'number') {
      totalItems.value = data.total_items
    }
    // Update URL without adding history entry
    router.replace({
      name: 'stuff-detail',
      params: { id: data.id },
      query: { position: data.position, total: totalItems.value, from: fromSource.value || undefined }
    })
  } catch {
    toaster.push('Failed to load item')
  } finally {
    navigating.value = false
  }
}

function goFirst() {
  navigateToPosition(0)
}

function goPrev() {
  navigateToPosition(currentPosition.value - 1)
}

function goNext() {
  navigateToPosition(currentPosition.value + 1)
}

function goLast() {
  navigateToPosition(totalItems.value - 1)
}

// Clarify functions
function openClarify() {
  showClarify.value = true
}

function closeClarify() {
  showClarify.value = false
}

function cancelClarify() {
  clarifyModel().cancel()
  closeClarify()
}

async function onClarifyDone() {
  // Navigate to next item and continue clarifying
  const newTotal = totalItems.value - 1
  if (newTotal <= 0) {
    // No more items - close clarify and go to inbox
    showClarify.value = false
    router.push({ name: 'inbox', query: { celebrate: '1' } })
    return
  }

  // Get next item (same position, or previous if we were at the end)
  const nextPos = currentPosition.value >= newTotal ? newTotal - 1 : currentPosition.value

  try {
    const data = await getStuffByPosition(nextPos)
    item.value = { ...data }
    currentPosition.value = data.position
    totalItems.value = data.total_items ?? newTotal
    router.replace({
      name: 'stuff-detail',
      params: { id: data.id },
      query: { position: data.position, total: totalItems.value }
    })

    // Restart clarify for the new item
    const clarify = clarifyModel()
    clarify.start(item.value, isMobile.value ? 'sheet' : 'modal')
  } catch {
    showClarify.value = false
    router.push({ name: 'inbox' })
  }
}

// Action button handlers

function truncateTitle(title, maxLen = 30) {
  if (!title || title.length <= maxLen) return title
  return title.slice(0, maxLen).trim() + '…'
}

async function onMarkDone() {
  actionLoading.value = 'done'
  const title = truncateTitle(item.value.title)
  try {
    await apiClient.completeStuff(item.value.id)
    statsModel().refreshStats()
    undo.record({ op: 'complete', item: item.value, title, message: `"${title}" completed` })
    await navigateToNextOrPrev()
  } catch (err) {
    toaster.push(err.message || 'Failed to complete item')
  } finally {
    actionLoading.value = null
  }
}

async function navigateToNextOrPrev() {
  const newTotal = totalItems.value - 1
  let backRoute = (fromSource.value && FROM_ROUTES[fromSource.value]) || 'inbox'
  if (backRoute === 'inbox') {
    // State-based fallback
    if (isCompleted.value) backRoute = 'completed'
    else if (isSomeday.value) backRoute = 'someday'
  }

  if (newTotal <= 0) {
    router.push({ name: backRoute, query: backRoute === 'inbox' ? { celebrate: '1' } : undefined })
    return
  }

  // Try same position (next item slides into this one), or previous if we were at the last
  const nextPos = currentPosition.value >= newTotal ? newTotal - 1 : currentPosition.value

  try {
    const data = await positionGetter()(nextPos)

    // Mixed-type lists - redirect if type changed
    if (fromMixedList.value && data.type !== 'STUFF') {
      const query = { position: data.position, total: data.total_items ?? newTotal, from: fromSource.value }
      const name = data.type === 'ACTION' ? 'action-detail' : 'project-detail'
      router.replace({ name, params: { id: data.id }, query })
      return
    }

    item.value = { ...data }
    currentPosition.value = data.position
    totalItems.value = data.total_items ?? newTotal
    router.replace({
      name: 'stuff-detail',
      params: { id: data.id },
      query: { position: data.position, total: totalItems.value, from: fromSource.value || undefined }
    })
  } catch {
    router.push({ name: backRoute })
  }
}

async function onMoveTo(destination) {
  showMoveDialog.value = false
  const itemId = item.value.id

  const destinationLabels = {
    action: 'Next Actions',
    today: 'Today',
    calendar: 'Calendar',
    waiting: 'Waiting For',
    project: 'Projects',
    someday: 'Someday',
    reference: 'Reference'
  }

  // Special handling for calendar - need date input
  if (destination === 'calendar') {
    dialogItemId = itemId
    const scheduleData = await mover.showSchedule({ date: '', time: '', duration: null })
    dialogItemId = null
    if (!scheduleData || !scheduleData.date || item.value?.id !== itemId) return // User cancelled, or the item left

    actionLoading.value = 'move'
    try {
      await apiClient.clarifyToAction(itemId, {
        title: item.value.title,
        description: item.value.description || '',
        deferType: 'scheduled',
        deferDate: scheduleData.date,
        deferTime: scheduleData.time || null,
        deferDuration: scheduleData.duration || null,
        reminders: scheduleData.reminders
      })
      statsModel().refreshStats()
      toaster.success(`"${truncateTitle(item.value.title)}" moved to Calendar`)
      await navigateToNextOrPrev()
    } catch (err) {
      toaster.push(err.message || 'Failed to move item')
    } finally {
      actionLoading.value = null
    }
    return
  }

  // Special handling for waiting - need waiting_for input
  if (destination === 'waiting') {
    dialogItemId = itemId
    const pick = await mover.showWaiting({ waitingFor: '' })
    dialogItemId = null
    if (!pick || item.value?.id !== itemId) return // User cancelled, or the item left

    actionLoading.value = 'move'
    try {
      if (pick.kind === 'connection') {
        const created = await apiClient.clarifyToAction(itemId, {
          title: item.value.title,
          description: item.value.description || ''
        })
        await apiClient.delegateAction(created.id, pick.userId, pick.email)
      } else {
        await apiClient.clarifyToAction(itemId, {
          title: item.value.title,
          description: item.value.description || '',
          waitingFor: pick.value
        })
      }
      statsModel().refreshStats()
      toaster.success(`"${truncateTitle(item.value.title)}" moved to Waiting For`)
      await navigateToNextOrPrev()
    } catch (err) {
      if (isNotConnection(err)) {
        toaster.push(notConnectionCopy.inNext(recipientLabel(err, pick.email)))
        refreshConnections()
        statsModel().refreshStats()
        await navigateToNextOrPrev()
      } else {
        toaster.push(err.message || 'Failed to move item')
      }
    } finally {
      actionLoading.value = null
    }
    return
  }

  // Special handling for today - transform to action with today state
  if (destination === 'today') {
    actionLoading.value = 'move'
    try {
      await apiClient.clarifyToAction(item.value.id, {
        title: item.value.title,
        description: item.value.description || '',
        state: 'today'
      })
      statsModel().refreshStats()
      toaster.success(`"${truncateTitle(item.value.title)}" moved to Today`)
      await navigateToNextOrPrev()
    } catch (err) {
      toaster.push(err.message || 'Failed to move item')
    } finally {
      actionLoading.value = null
    }
    return
  }

  // Special handling for project - prompt for outcome
  if (destination === 'project') {
    dialogItemId = itemId
    const outcome = await mover.showOutcome()
    dialogItemId = null
    if (!outcome || item.value?.id !== itemId) return

    actionLoading.value = 'move'
    try {
      await apiClient.clarifyToProject(itemId, {
        title: item.value.title,
        description: item.value.description || '',
        outcome
      })
      statsModel().refreshStats()
      toaster.success(`"${truncateTitle(item.value.title)}" moved to ${destinationLabels[destination]}`)
      await navigateToNextOrPrev()
    } catch (err) {
      toaster.push(err.message || 'Failed to move item')
    } finally {
      actionLoading.value = null
    }
    return
  }

  actionLoading.value = 'move'

  try {
    switch (destination) {
      case 'action':
        await apiClient.clarifyToAction(item.value.id, {
          title: item.value.title,
          description: item.value.description || ''
        })
        break
      case 'someday':
        await apiClient.clarifyToSomeday(item.value.id)
        break
      case 'reference':
        await apiClient.clarifyToReference(item.value.id)
        break
    }
    statsModel().refreshStats()
    const title = truncateTitle(item.value.title)
    const message = `"${title}" moved to ${destinationLabels[destination]}`
    if (destination === 'someday') undo.record({ op: 'move', item: item.value, title, to: 'SOMEDAY', message })
    else toaster.success(message)
    await navigateToNextOrPrev()
  } catch (err) {
    toaster.push(err.message || 'Failed to move item')
  } finally {
    actionLoading.value = null
  }
}

async function onTrash() {
  actionLoading.value = 'trash'
  try {
    await trashStuff(item.value.id)
    await afterTrash(true)
  } catch (err) {
    toaster.push(err.message || 'Failed to move item to trash')
  } finally {
    actionLoading.value = null
  }
}

// Also runs for a trash made elsewhere: the toast only for the user's own change
async function afterTrash(withToast) {
  if (withToast) {
    const title = truncateTitle(item.value.title)
    undo.record({ op: 'trash', item: item.value, title, message: `"${title}" moved to trash` })
  }
  if (isSomeday.value) {
    router.push({ name: 'someday' })
  } else {
    await navigateToNextOrPrev()
  }
}

async function onUndo() {
  actionLoading.value = 'undo'
  const title = truncateTitle(item.value.title)
  try {
    await apiClient.uncompleteStuff(item.value.id)
    statsModel().refreshStats()
    toaster.success(`"${title}" restored to inbox`)
    router.push({ name: 'completed' })
  } catch (err) {
    toaster.push(err.message || 'Failed to restore item')
  } finally {
    actionLoading.value = null
  }
}

async function onActivate() {
  actionLoading.value = 'activate'
  const title = truncateTitle(item.value.title)
  try {
    await apiClient.activateStuff(item.value.id)
    statsModel().refreshStats()
    undo.record({ op: 'move', item: item.value, title, to: 'INBOX', message: `"${title}" moved to Inbox` })
    router.push({ name: 'someday' })
  } catch (err) {
    toaster.push(err.message || 'Failed to activate item')
  } finally {
    actionLoading.value = null
  }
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

.detail-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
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

.detail-position {
  position: relative;
  color: var(--color-text-primary);
  min-width: 60px;
  text-align: center;
  padding: 0 4px;
}

.detail-nav-buttons {
  display: flex;
  align-items: center;
  gap: 2px;
}

.detail-nav-btn {
  font-size: var(--font-size-xs);
}

.detail-nav-icon {
  width: 18px;
  height: 18px;
}

.detail-nav-spinner {
  position: absolute;
  inset: 0;
  margin: auto;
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

/* ── Meta (State / Type) ── */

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

.detail-title--completed {
  text-decoration: line-through;
  color: var(--color-text-secondary);
  opacity: 0.6;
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

/* ── Action buttons ── */
.detail-actions {
  display: flex;
  gap: 8px;
  padding: 16px 24px 16px 32px; /* 42px icon + 8px gap */
}

/* ── Section areas (description) ── */
.detail-section-area {
  padding: 12px 24px 12px 32px; /* 42px icon + 8px gap */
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

/* ── Metadata section ── */
.detail-metadata {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 16px 24px 24px 32px; /* 42px icon + 8px gap */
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

.detail-section-textarea:disabled,
.detail-title-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}


/* ── Clarify Slide-over ── */
.clarify-slideover-overlay {
  position: fixed;
  inset: 0;
  background: var(--color-overlay-light);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}

.clarify-slideover {
  width: 480px;
  max-width: 100%;
  height: 100%;
  background: var(--color-bg-primary);
  box-shadow: -4px 0 20px rgba(0, 0, 0, 0.15);
  animation: slideInRight 0.3s ease;
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
  }
  to {
    transform: translateX(0);
  }
}

/* ── Responsive ── */
@media (max-width: 768px) {
  .detail-header {
    padding: 8px 12px;
  }

  .detail-header-left {
    gap: 6px;
  }

  .detail-header-right {
    gap: 8px;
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

  .clarify-slideover {
    display: none;
  }
}

.detail-person-email {
  display: block;
  color: var(--color-text-tertiary);
  overflow-wrap: anywhere;
}
</style>
