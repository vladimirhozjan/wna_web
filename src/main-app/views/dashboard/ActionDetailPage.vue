<template>
    <div class="detail-page">

      <!-- Header -->
      <div class="detail-header">
        <div class="detail-header-left">
          <a class="text-body-m detail-back-link" @click="goBack">&lt;</a>
          <span class="text-body-s detail-meta-link" @click="goBack">{{ backLabel }}</span>
        </div>
        <div v-if="action && hasPositionNav" class="detail-header-right">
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
            :icon="NextIcon"
            title="This action is no longer here"
            text="It may have been deleted, moved to trash, or you no longer have access."
            buttonText="Go to Next Actions"
            @action="goToNext"
        />
      </div>

      <!-- Content -->
      <div v-else-if="action" ref="detailBodyRef" class="detail-body auto-scrollbar" :class="{ scrolling: bodyScrolling }">

        <!-- Title area -->
        <div class="detail-title-area">
          <ActionIcon class="detail-type-icon" />
          <div class="detail-title-wrapper">
            <div v-if="savingField === 'title'" class="detail-section-overlay">
              <Spinner />
            </div>
            <h2
                class="text-h2 detail-title"
                :class="{ 'detail-title--hidden': editingField === 'title', 'detail-title--completed': isCompleted }"
                @click="startEdit('title', action.title)"
            >{{ editingField === 'title' ? (editValue || ' ') : action.title }}</h2>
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

        <!-- Recurring indicator -->
        <div v-if="action.recurring_parent_id" class="text-body-s detail-recurring-badge" @click="goToRecurring">
          <RecurringIcon class="detail-recurring-icon" width="16" height="16" />
          <span>Recurring</span>
        </div>

        <!-- Assignee chip (shared-project actions) -->
        <div v-if="isSharedAction" class="text-body-s detail-assignee-chip">
          <UserAvatar v-if="action.assigned_to" :email="assigneeAvatar.email" :name="assigneeAvatar.name" :picture-url="assigneeAvatar.picture_url" :size="22" />
          <span v-if="assigneePerson?.name" class="detail-assignee-chip__text">
            <span class="detail-assignee-chip__name">Assigned to {{ assigneePerson.name }}</span>
            <span class="detail-assignee-chip__email">&nbsp;· {{ assigneePerson.email }}</span>
          </span>
          <span v-else-if="action.assigned_to">Assigned to {{ assigneeLabel }}</span>
          <span v-else class="detail-assignee-chip__unassigned">Unassigned</span>
        </div>

        <!-- Weekly Review link -->
        <div v-if="action.recurring_parent_id && action.recurring_parent_id === reviewTemplateId" class="text-body-s detail-review-badge" @click="goToReview">
          <ReviewIcon class="detail-review-badge__icon" />
          <span>Start Weekly Review</span>
        </div>

        <!-- Action buttons -->
        <div v-if="visibleActions.length" ref="detailActionsRef" class="detail-actions">
          <Btn
              v-if="visibleActions.includes('undo')"
              variant="primary"
              size="sm"
              :loading="actionLoading === 'undo'"
              @click="onUndo"
          >
            Undo
          </Btn>
          <Btn
              v-if="visibleActions.includes('activate')"
              variant="primary"
              size="sm"
              :loading="actionLoading === 'activate'"
              @click="onActivate"
          >
            Activate
          </Btn>
          <Btn
              v-if="visibleActions.includes('gotit')"
              variant="primary"
              size="sm"
              :loading="actionLoading === 'unwait'"
              @click="onGotIt"
          >
            Got it
          </Btn>
          <Btn
              v-if="visibleActions.includes('assign')"
              variant="primary"
              size="sm"
              :loading="assignLoading"
              @click="onAssignToMe"
          >
            Assign to me
          </Btn>
          <Btn
              v-if="visibleActions.includes('done')"
              variant="secondary"
              size="sm"
              :loading="actionLoading === 'done'"
              @click="onMarkDone"
          >
            Done
          </Btn>
          <Dropdown v-if="visibleActions.includes('move')" v-model="showMoveDialog" title="Move to">
            <template #trigger>
              <Btn
                  variant="secondary"
                  size="sm"
                  :loading="actionLoading === 'move'"
              >
                Move
              </Btn>
            </template>
            <button v-if="action.state !== 'NEXT'" class="dropdown-item" @click="onMoveTo('NEXT')"><NextIcon class="dropdown-item-icon" /> Next Actions</button>
            <button v-if="action.state !== 'TODAY'" class="dropdown-item" @click="onMoveTo('TODAY')"><TodayIcon class="dropdown-item-icon" /> Today</button>
            <button v-if="action.state !== 'CALENDAR'" class="dropdown-item" @click="onMoveTo('CALENDAR')"><CalendarIcon class="dropdown-item-icon" /> Calendar</button>
            <button v-if="action.state !== 'WAITING'" class="dropdown-item" @click="onMoveTo('WAITING')"><WaitingIcon class="dropdown-item-icon" /> Waiting For</button>
            <template v-if="!isProjectShared">
              <button v-if="action.state !== 'SOMEDAY'" class="dropdown-item" @click="onMoveTo('SOMEDAY')"><SomedayIcon class="dropdown-item-icon" /> Someday</button>
              <button class="dropdown-item" @click="onMoveTo('PROJECT')"><ProjectsIcon class="dropdown-item-icon" /> Projects</button>
              <button class="dropdown-item" @click="onMoveTo('REFERENCE')"><ReferenceIcon class="dropdown-item-icon" /> Reference</button>
            </template>
          </Dropdown>
          <Btn
              v-if="visibleActions.includes('unassign')"
              variant="ghost"
              size="sm"
              :loading="unassignLoading"
              @click="onUnassignMine"
          >
            Unassign
          </Btn>
          <Btn
              v-if="visibleActions.includes('trash')"
              variant="ghost-danger"
              size="sm"
              :loading="actionLoading === 'trash'"
              @click="onTrash"
          >
            Trash
          </Btn>
          <Dropdown v-if="overflowActions.length" v-model="showMoreMenu" title="More">
            <template #trigger>
              <Btn variant="icon" size="sm" title="More" data-testid="detail-more-menu"><MoreIcon class="detail-more-icon" /></Btn>
            </template>
            <template #default="{ close }">
              <button v-if="overflowActions.includes('unassign')" class="dropdown-item" :disabled="unassignLoading" @click="close(); onUnassignMine()">Unassign</button>
              <button v-if="overflowActions.includes('trash')" class="dropdown-item dropdown-item--danger" :disabled="actionLoading === 'trash'" @click="close(); onTrash()">Trash</button>
            </template>
          </Dropdown>
        </div>
        <div v-else-if="showViewOnly" class="detail-view-only">
          <Alert type="info" title="View only" message="You can view this shared project but not change it." />
        </div>

        <!-- Project section (if action belongs to a project) -->
        <div v-if="action.project" class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Project</label>
          <div class="detail-section-wrapper">
            <a class="text-body-m detail-project-link" @click="goToProject">
              <ProjectsIcon class="detail-project-link__icon" />
              <span>{{ action.project.title || 'View project' }}</span>
            </a>
          </div>
        </div>

        <!-- Delegated-from section (action clarified from a delegation) -->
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
                :class="{ 'detail-section-content--empty': !action.description }"
                @click="startEdit('description', action.description || '')"
            >{{ action.description || 'Add a description...' }}</p>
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

        <!-- Tags section -->
        <div class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">
            Tags
            <span v-if="isSharedAction" class="detail-tag-private-hint">Private to you</span>
          </label>
          <div class="detail-section-wrapper">
            <div v-if="editingField !== 'tags'" class="detail-tags-display" @click="startTagEdit">
              <span v-if="action.tags && action.tags.length > 0" class="detail-tags-chips">
                <span v-for="tag in action.tags" :key="tag" class="text-body-s detail-tag-chip">{{ tag }}</span>
              </span>
              <span v-else class="text-body-m detail-section-content detail-section-content--empty">Add tags...</span>
            </div>
            <template v-else>
              <TagInput
                  v-model="editTags"
                  :disabled="savingField === 'tags'"
              />
              <div class="detail-section-actions">
                <Btn
                    variant="primary"
                    size="sm"
                    :disabled="savingField === 'tags'"
                    :loading="savingField === 'tags'"
                    @mousedown.prevent
                    @click="saveTags"
                >Save</Btn>
                <Btn
                    variant="secondary"
                    size="sm"
                    :disabled="savingField === 'tags'"
                    @mousedown.prevent
                    @click="cancelEdit"
                >Cancel</Btn>
              </div>
            </template>
          </div>
        </div>

        <!-- Waiting For section (only for WAITING state) -->
        <div v-if="isWaiting" class="detail-section-area">
          <label class="text-body-s fw-semibold detail-section-label">Waiting on</label>
          <div class="detail-section-wrapper">
            <p class="text-body-m detail-section-content">
              <span class="detail-waiting-for">{{ waitingPerson?.name || action.waiting_for || 'Unknown' }}</span>
              <span v-if="action.waiting_since" class="detail-waiting-since">{{ formatWaitingDuration(action.waiting_since) }}</span>
              <span v-if="waitingPerson?.name" class="text-body-s detail-person-email">{{ waitingPerson.email }}</span>
            </p>
          </div>
        </div>

        <!-- Dates Section (collapsible) -->
        <div class="detail-section-area">
          <div class="detail-section-header" @click="toggleDatesSection">
            <label class="text-body-s fw-semibold detail-section-label">Dates</label>
            <span v-if="!datesExpanded && !hasAnyDate" class="text-body-m detail-section-content detail-section-content--empty detail-section-content--inline">Add dates...</span>
            <span v-else-if="!datesExpanded" class="text-body-m detail-section-content detail-section-content--inline">{{ datesSummary }}</span>
            <span class="text-footnote detail-section-toggle">{{ datesExpanded ? '▼' : '▶' }}</span>
          </div>

          <div v-if="datesExpanded" class="detail-dates-grid">
            <!-- Scheduled Date -->
            <div class="detail-date-row">
              <label class="text-body-s fw-semibold detail-date-label">Scheduled</label>
              <!-- Disabled when start or due is set -->
              <div v-if="isScheduledDisabled" class="detail-section-wrapper">
                <p class="text-body-m detail-section-content detail-section-content--disabled">Not available (has start or due date)</p>
              </div>
              <!-- Display mode -->
              <div v-else-if="editingField !== 'scheduled'" class="detail-section-wrapper">
                <p
                    class="text-body-m detail-section-content"
                    :class="{ 'detail-section-content--empty': !action.scheduled_date }"
                    @click="startScheduledEdit"
                >{{ scheduledDisplay }}</p>
              </div>
              <!-- Edit mode -->
              <div v-else class="detail-date-edit-wrapper" @keyup.esc="cancelEdit">
                <DateTimeInput
                    ref="scheduledDateInput"
                    :date="dateEdit.date"
                    @update:date="dateEdit.date = $event"
                    :time="dateEdit.time"
                    @update:time="dateEdit.time = $event"
                    :duration="dateEdit.duration"
                    @update:duration="dateEdit.duration = $event"
                    :with-duration="true"
                    :clearable="true"
                    :disabled="savingField === 'scheduled'"
                />
                <div class="detail-section-actions">
                  <Btn variant="primary" size="sm" :loading="savingField === 'scheduled'" @mousedown.prevent @click="saveScheduledField">Save</Btn>
                  <Btn variant="secondary" size="sm" :disabled="savingField === 'scheduled'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
                  <Btn v-if="action.scheduled_date" variant="ghost-danger" size="sm" :disabled="savingField === 'scheduled'" @mousedown.prevent @click="clearScheduledField">Clear</Btn>
                </div>
              </div>
            </div>

            <!-- Reminders (scheduled actions, the doer only) -->
            <div v-if="showReminders" class="detail-date-row" data-testid="detail-reminders">
              <label class="text-body-s fw-semibold detail-date-label">
                Reminders
                <span v-if="isSharedAction" class="detail-tag-private-hint">Only you get these</span>
              </label>
              <div v-if="editingField !== 'reminders'" class="detail-section-wrapper">
                <p
                    v-if="!action.reminders?.length"
                    class="text-body-m detail-section-content detail-section-content--empty"
                    @click="startRemindersEdit"
                >Add a reminder...</p>
                <p v-else class="text-body-m detail-section-content detail-reminders" @click="startRemindersEdit">
                  <span v-for="(r, i) in action.reminders" :key="i" class="detail-reminder" data-testid="detail-reminder">{{ reminderSummary(r, is12h) }}<span v-if="reminderStatusLabel(r)" class="detail-reminder-status"> · {{ reminderStatusLabel(r) }}</span></span>
                </p>
              </div>
              <div v-else class="detail-date-edit-wrapper" @keyup.esc="cancelEdit">
                <ReminderInput
                    v-model="editReminders"
                    :all-day="!action.scheduled_time"
                    :date="action.scheduled_date"
                    :time="action.scheduled_time"
                    :disabled="savingField === 'reminders'"
                />
                <div class="detail-section-actions">
                  <Btn variant="primary" size="sm" :loading="savingField === 'reminders'" @mousedown.prevent @click="saveReminders">Save</Btn>
                  <Btn variant="secondary" size="sm" :disabled="savingField === 'reminders'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
                </div>
              </div>
            </div>

            <!-- Start Date -->
            <div class="detail-date-row">
              <label class="text-body-s fw-semibold detail-date-label">Start</label>
              <!-- Disabled when scheduled is set -->
              <div v-if="isStartDueDisabled" class="detail-section-wrapper">
                <p class="text-body-m detail-section-content detail-section-content--disabled">Not available (has scheduled date)</p>
              </div>
              <!-- Display mode -->
              <div v-else-if="editingField !== 'start_date'" class="detail-section-wrapper">
                <p
                    class="text-body-m detail-section-content"
                    :class="{ 'detail-section-content--empty': !action.start_date }"
                    @click="startStartEdit"
                >{{ startDisplay }}</p>
              </div>
              <!-- Edit mode -->
              <div v-else class="detail-date-edit-wrapper" @keyup.esc="cancelEdit">
                <DateTimeInput
                    ref="startDateInput"
                    :date="dateEdit.date"
                    @update:date="dateEdit.date = $event"
                    :time="dateEdit.time"
                    @update:time="dateEdit.time = $event"
                    :with-duration="false"
                    :clearable="true"
                    :disabled="savingField === 'start_date'"
                />
                <div class="detail-section-actions">
                  <Btn variant="primary" size="sm" :loading="savingField === 'start_date'" @mousedown.prevent @click="saveStartField">Save</Btn>
                  <Btn variant="secondary" size="sm" :disabled="savingField === 'start_date'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
                  <Btn v-if="action.start_date" variant="ghost-danger" size="sm" :disabled="savingField === 'start_date'" @mousedown.prevent @click="clearStartField">Clear</Btn>
                </div>
              </div>
            </div>

            <!-- Due Date -->
            <div class="detail-date-row">
              <label class="text-body-s fw-semibold detail-date-label">Due</label>
              <!-- Disabled when scheduled is set -->
              <div v-if="isStartDueDisabled" class="detail-section-wrapper">
                <p class="text-body-m detail-section-content detail-section-content--disabled">Not available (has scheduled date)</p>
              </div>
              <!-- Display mode -->
              <div v-else-if="editingField !== 'due_date'" class="detail-section-wrapper">
                <p
                    class="text-body-m detail-section-content"
                    :class="{ 'detail-section-content--empty': !action.due_date }"
                    @click="startDateEdit('due_date')"
                >{{ formatDateTimeDisplay(action.due_date, action.due_time) || 'Not set' }}</p>
              </div>
              <!-- Edit mode -->
              <div v-else class="detail-date-edit-wrapper" @keyup.esc="cancelEdit">
                <DateTimeInput
                    ref="dueDateInput"
                    :date="dateEdit.date"
                    @update:date="dateEdit.date = $event"
                    :time="dateEdit.time"
                    @update:time="dateEdit.time = $event"
                    :with-duration="false"
                    :clearable="true"
                    :disabled="savingField === 'due_date'"
                />
                <div class="detail-section-actions">
                  <Btn variant="primary" size="sm" :loading="savingField === 'due_date'" @mousedown.prevent @click="saveDateField('due_date')">Save</Btn>
                  <Btn variant="secondary" size="sm" :disabled="savingField === 'due_date'" @mousedown.prevent @click="cancelEdit">Cancel</Btn>
                  <Btn v-if="action.due_date" variant="ghost-danger" size="sm" :disabled="savingField === 'due_date'" @mousedown.prevent @click="clearDateField('due_date')">Clear</Btn>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Attachments section -->
        <AttachmentSection v-if="action.id" :entity-type="'action'" :item-id="action.id" />

        <!-- Comments section -->
        <CommentSection v-if="action.id" :entity-type="'action'" :item-id="action.id" :members="projectMembers" />

        <!-- Metadata section -->
        <div class="detail-metadata">
          <span class="detail-metadata-item">
            <span class="text-footnote detail-metadata-label">Created</span>
            <span class="text-footnote detail-metadata-value">{{ formatDate(action.created) }}</span>
          </span>
          <span class="text-footnote detail-metadata-separator">·</span>
          <span class="detail-metadata-item">
            <span class="text-footnote detail-metadata-label">Updated</span>
            <span class="text-footnote detail-metadata-value">{{ formatDate(action.updated) }}</span>
          </span>
        </div>

      </div>

    </div>

</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Btn from '../../components/Btn.vue'
import Dropdown from '../../components/Dropdown.vue'
import Alert from '../../components/Alert.vue'
import TagInput from '../../components/TagInput.vue'
import CommentSection from '../../components/CommentSection.vue'
import AttachmentSection from '../../components/AttachmentSection.vue'
import DateTimeInput from '../../components/DateTimeInput.vue'
import ReminderInput from '../../components/ReminderInput.vue'
import UserAvatar from '../../components/UserAvatar.vue'
import { nextActionModel } from '../../scripts/models/nextActionModel.js'
import { usePlacePart } from '../../scripts/models/assistantPlace.js'
import { projectModel } from '../../scripts/models/projectModel.js'
import { errorModel } from '../../scripts/core/errorModel.js'
import { undoModel } from '../../scripts/core/undoModel.js'
import { authModel } from '../../scripts/core/authModel.js'
import apiClient, { deferAction, undeferAction, setDueDate, clearDueDate, waitAction, unwaitAction, delegateAction, todayAction, activateAction, assignAction, unassignAction } from '../../scripts/core/apiClient.js'
import { isNotConnection, recipientLabel, refreshConnections, notConnectionCopy } from '../../scripts/core/notConnection.js'
import { personOf } from '../../scripts/core/person.js'
import { connectionModel } from '../../scripts/models/connectionModel.js'
import { statsModel } from '../../scripts/models/statsModel.js'
import { moveModel } from '../../scripts/models/moveModel.js'
import { shortcutModel } from '../../scripts/core/shortcutModel.js'
import { tagModel } from '../../scripts/models/tagModel.js'
import ActionIcon from '../../assets/ActionIcon.vue'
import NextIcon from '../../assets/NextIcon.vue'
import TodayIcon from '../../assets/TodayIcon.vue'
import WaitingIcon from '../../assets/WaitingIcon.vue'
import CalendarIcon from '../../assets/CalendarIcon.vue'
import SomedayIcon from '../../assets/SomedayIcon.vue'
import ProjectsIcon from '../../assets/ProjectsIcon.vue'
import ReferenceIcon from '../../assets/ReferenceIcon.vue'
import ReviewIcon from '../../assets/ReviewIcon.vue'
import MoreIcon from '../../assets/MoreIcon.vue'
import RecurringIcon from '../../assets/RecurringIcon.vue'
import TriangleLeftIcon from '../../assets/TriangleLeftIcon.vue'
import TriangleRightIcon from '../../assets/TriangleRightIcon.vue'
import ChevronsLeftIcon from '../../assets/ChevronsLeftIcon.vue'
import ChevronsRightIcon from '../../assets/ChevronsRightIcon.vue'
import { reviewModel } from '../../scripts/models/reviewModel.js'
import { settingsModel } from '../../scripts/models/settingsModel.js'
import { useAutoGrow } from '../../scripts/core/useAutoGrow.js'
import { useOverflowFit } from '../../scripts/core/useOverflowFit.js'
import { formatDate as toDateStr } from '../../scripts/core/dateUtils.js'
import { reminderSummary, reminderStatusLabel, toWriteReminders } from '../../scripts/core/reminders.js'
import Spinner from '../../components/Spinner.vue'
import EmptyState from '../../components/EmptyState.vue'
import { liveClient, onLivePacket } from '../../scripts/core/liveClient.js'
import { useAutoHideScrollbar } from '../../scripts/core/useAutoHideScrollbar.js'

const route = useRoute()
const router = useRouter()
const toaster = errorModel()
const undo = undoModel()
const mover = moveModel()
// The item a move dialog is open for; the dialog closes when that item leaves (live)
let dialogItemId = null
const tagMdl = tagModel()
const { reviewTemplateId } = reviewModel()
const settings = settingsModel()

const nextModel = nextActionModel()
const auth = authModel()

const {
  error,
  getAction,
  updateAction,
  trashAction,
  completeAction,
  changeActionState,
} = nextModel

// Source tracking (next, today, etc.)
const fromSource = ref(null)

const action = ref(null)
const notFound = ref(false)
usePlacePart(() => notFound.value ? { hidden: true }
    : { item: { type: 'action', id: route.params.id, title: action.value?.id === route.params.id ? action.value.title : undefined } })
const pageLoading = ref(true)
const editingField = ref(null)
const editValue = ref('')
const savingField = ref(null)
const titleInput = ref(null)
const descriptionInput = ref(null)
useAutoGrow(descriptionInput)
const actionLoading = ref(null)
const showMoveDialog = ref(false)
const showMoreMenu = ref(false)
const detailBodyRef = ref(null)
const detailActionsRef = ref(null)

const { scrolling: bodyScrolling } = useAutoHideScrollbar(detailBodyRef)

// Tags state
const editTags = ref([])

// Date section state
const datesExpanded = ref(false)
const dateEdit = ref({ date: '', time: null, duration: null })
const scheduledDateInput = ref(null)
const startDateInput = ref(null)
const dueDateInput = ref(null)
const editReminders = ref([])

// Navigation state
const currentPosition = ref(0)
const totalItems = ref(1)
const navigating = ref(false)
// The open action has left the list it was opened from (changed elsewhere)
const positionLost = ref(false)

// From-source route and label mappings
const FROM_ROUTES = {
  inbox: 'inbox', next: 'next', today: 'today', calendar: 'calendar',
  waiting: 'waiting-for', completed: 'completed', someday: 'someday',
  projects: 'projects', engage: 'engage', overdue: 'overdue',
  reference: 'reference',
}

const FROM_LABELS = {
  inbox: 'Inbox', next: 'Next', today: 'Today', calendar: 'Calendar',
  waiting: 'Waiting For', completed: 'Completed', someday: 'Someday / Maybe',
  projects: 'Projects', engage: 'Dashboard', overdue: 'Overdue',
  reference: 'Reference', recurring: 'Recurring',
}

// Sources that don't support position-based navigation
const NO_POSITION_SOURCES = ['calendar', 'engage', 'overdue', 'project', 'recurring', 'reference']

// Computed
const isCompleted = computed(() => action.value?.state === 'COMPLETED')
const isSomeday = computed(() => action.value?.state === 'SOMEDAY')
const isWaiting = computed(() => action.value?.state === 'WAITING')

// Delegated-from label (mirrors MetadataRow.vue resolution order)
const delegatedFromLabel = computed(() =>
    action.value?.delegated_from?.name
    || action.value?.delegated_from_user_email
    || action.value?.delegated_from_user_name
    || ''
)

// People: the own user, connections, then the members of a shared action's project
const conn = connectionModel()
const projectMembers = ref([])
const sharedProjectId = computed(() => (action.value?.project_shared ? action.value.project?.id || null : null))

async function loadProjectMembers() {
  const projectId = sharedProjectId.value
  if (!projectId) {
    projectMembers.value = []
    return
  }
  try {
    const data = await apiClient.listProjectMembers(projectId)
    if (sharedProjectId.value === projectId) projectMembers.value = data.members || []
  } catch { /* names fall back to the stored text */ }
}

watch(sharedProjectId, loadProjectMembers)

function personFor(userId) {
  return personOf(userId, { me: auth.currentUser.value, connections: conn.connections.value, members: projectMembers.value })
}

const delegatedFromPerson = computed(() => personFor(action.value?.delegated_from?.user_id))
const waitingPerson = computed(() => personFor(action.value?.waiting_for_user_id))

// Shared-project flags — detected via BE assignment metadata; inert until those fields exist
const myUserId = computed(() => auth.currentUser.value?.id || null)
const myTier = computed(() => auth.currentUser.value?.subscription_tier || 'free')
const isSharedAction = computed(() => {
  const a = action.value
  if (!a) return false
  if (a.project_shared === true) return true
  return Object.prototype.hasOwnProperty.call(a, 'assigned_to')
})
const isAssignedToMe = computed(() =>
    isSharedAction.value && action.value?.assigned_to && action.value.assigned_to === myUserId.value
)
const isUnassigned = computed(() =>
    isSharedAction.value && !action.value?.assigned_to
)
// Shared-action buttons follow the viewer's role on the project; no my_role = no longer a member
const isProjectShared = computed(() => action.value?.project_shared === true)
const viewerRole = computed(() => (isProjectShared.value ? action.value.my_role || null : null))
const canEditBacklog = computed(() => viewerRole.value === 'owner' || viewerRole.value === 'write')
const isActive = computed(() => !isCompleted.value && !isSomeday.value)
// Done / Trash on a shared action: own claim (any role), or an unassigned backlog action for owner / write
const canFinish = computed(() => {
  if (!isActive.value) return false
  if (!isProjectShared.value) return true
  if (isAssignedToMe.value) return !!viewerRole.value
  return isUnassigned.value && canEditBacklog.value
})
// Move / Got it on a shared action: only the assignee, as a Team owner / write member
const canMove = computed(() => {
  if (isCompleted.value) return false
  if (!isProjectShared.value) return true
  return isActive.value && isAssignedToMe.value && canEditBacklog.value && myTier.value === 'team'
})
// Legacy shared Someday rows: Activate + Trash for the owner only
const canManageSomeday = computed(() => isSomeday.value && (!isProjectShared.value || viewerRole.value === 'owner'))
const canAssign = computed(() =>
    isActive.value && isUnassigned.value && myTier.value === 'team' && canEditBacklog.value
)
const canUnassign = computed(() => isActive.value && isAssignedToMe.value && !!viewerRole.value)
// Only the completer may uncomplete, never a read-only member; legacy rows without completed_by keep Undo
const canUndo = computed(() =>
    (!action.value?.completed_by || action.value.completed_by === myUserId.value) && action.value?.my_role !== 'read_only'
)

// Detail action row: primary → Done → Move → Unassign → Trash; what doesn't fit the width goes to ⋯
const actionKeys = computed(() => {
  if (!action.value) return []
  if (isCompleted.value) return canUndo.value ? ['undo'] : []
  if (isSomeday.value) return canManageSomeday.value ? ['activate', ...(canMove.value ? ['move'] : []), 'trash'] : []
  const keys = []
  if (isWaiting.value && canMove.value) keys.push('gotit')
  if (canAssign.value) keys.push('assign')
  if (canFinish.value) keys.push('done')
  if (canMove.value) keys.push('move')
  if (canUnassign.value) keys.push('unassign')
  if (canFinish.value) keys.push('trash')
  return keys
})
const { visibleCount } = useOverflowFit(detailActionsRef, actionKeys, ['unassign', 'trash'])
const visibleActions = computed(() => actionKeys.value.slice(0, visibleCount.value))
const overflowActions = computed(() => actionKeys.value.slice(visibleActions.value.length))
const showViewOnly = computed(() => actionKeys.value.length === 0 && action.value?.my_role === 'read_only')

// Command palette "This item" — mirrors the action buttons below the title
const MOVE_COMMANDS = [
  { state: 'NEXT', label: 'Move to Next Actions' },
  { state: 'TODAY', label: 'Move to Today' },
  { state: 'CALENDAR', label: 'Move to Calendar' },
  { state: 'WAITING', label: 'Move to Waiting For' },
  { state: 'SOMEDAY', label: 'Move to Someday' },
  { state: 'PROJECT', label: 'Move to Projects' },
  { state: 'REFERENCE', label: 'Move to Reference' },
]
const SHARED_HIDDEN_MOVES = ['SOMEDAY', 'PROJECT', 'REFERENCE']
const itemCommands = computed(() => {
  if (pageLoading.value || notFound.value || !action.value) return []
  const commands = []
  if (isCompleted.value) {
    if (canUndo.value) commands.push({ label: 'Undo', run: onUndo })
  } else if (isSomeday.value) {
    if (canManageSomeday.value) commands.push({ label: 'Activate', run: onActivate }, { label: 'Trash', run: onTrash })
  } else {
    if (isWaiting.value && canMove.value) commands.push({ label: 'Got it', run: onGotIt })
    if (canFinish.value) commands.push({ label: 'Done', run: onMarkDone })
  }
  if (canMove.value) {
    for (const m of MOVE_COMMANDS) {
      if (isProjectShared.value && SHARED_HIDDEN_MOVES.includes(m.state)) continue
      if (m.state !== action.value.state) commands.push({ label: m.label, run: () => onMoveTo(m.state) })
    }
  }
  if (canAssign.value) commands.push({ label: 'Assign to me', run: onAssignToMe })
  if (canUnassign.value) commands.push({ label: 'Unassign', run: onUnassignMine })
  if (canFinish.value) commands.push({ label: 'Trash', run: onTrash })
  return commands
})
shortcutModel().registerItemCommands(itemCommands)
const assigneeLabel = computed(() => {
  const a = action.value
  if (!a?.assigned_to) return ''
  if (a.assigned_to === myUserId.value) return 'You'
  return personFor(a.assigned_to)?.email || a.assigned_to_email || 'a member'
})
const assigneePerson = computed(() => {
  const a = action.value
  if (!a?.assigned_to || a.assigned_to === myUserId.value) return null
  return personFor(a.assigned_to)
})
const assigneeAvatar = computed(() => {
  const a = action.value
  return personFor(a?.assigned_to) || { email: a?.assigned_to_email || '' }
})

const assignLoading = ref(false)
const unassignLoading = ref(false)
const isToday = computed(() => fromSource.value === 'today')
const fromCalendar = computed(() => fromSource.value === 'calendar')
const fromWaiting = computed(() => fromSource.value === 'waiting')
const fromProject = computed(() => fromSource.value === 'project')
const fromCompleted = computed(() => fromSource.value === 'completed')
const fromSomeday = computed(() => fromSource.value === 'someday')
const fromRecurring = computed(() => fromSource.value === 'recurring')
const fromEngage = computed(() => fromSource.value === 'engage')
const fromMixedList = computed(() => fromCompleted.value || fromSomeday.value)
const hasPositionNav = computed(() => !NO_POSITION_SOURCES.includes(fromSource.value) && !positionLost.value)

const backLabel = computed(() => {
  if (fromSource.value === 'project') return route.query.project_title || 'Project'
  if (fromSource.value && FROM_LABELS[fromSource.value]) return FROM_LABELS[fromSource.value]
  if (isCompleted.value) return 'Completed'
  if (isSomeday.value) return 'Someday / Maybe'
  if (isWaiting.value) return 'Waiting For'
  return 'Next'
})

// Date section computed
const hasAnyDate = computed(() =>
  action.value?.start_date || action.value?.scheduled_date || action.value?.due_date
)

const isScheduledDisabled = computed(() =>
  !action.value?.scheduled_date && !!(action.value?.start_date || action.value?.due_date)
)

const isStartDueDisabled = computed(() =>
  !!action.value?.scheduled_date
)

// Reminders go to the doer: the owner, or on a shared project the assignee (read-only members can't set them)
const showReminders = computed(() => {
  const a = action.value
  if (!a?.scheduled_date || !isActive.value || a.state === 'TRASH') return false
  if (!isSharedAction.value) return true
  return !!isAssignedToMe.value && !!viewerRole.value && viewerRole.value !== 'read_only'
})

const is12h = computed(() => settings.getCalendarSettings().timeFormat === '12h')

const scheduledDisplay = computed(() => {
  if (!action.value?.scheduled_date) return 'Not set'
  let display = formatDateTimeDisplay(action.value.scheduled_date, action.value.scheduled_time)
  if (action.value.scheduled_time && action.value.scheduled_duration) {
    display += ` (${action.value.scheduled_duration} min)`
  }
  return display
})

const startDisplay = computed(() => {
  if (!action.value?.start_date) return 'Not set'
  return formatDateTimeDisplay(action.value.start_date, action.value.start_time)
})

const datesSummary = computed(() => {
  const parts = []
  if (action.value?.scheduled_date) {
    let s = formatDateTimeDisplay(action.value.scheduled_date, action.value.scheduled_time)
    if (action.value.scheduled_time && action.value.scheduled_duration) {
      s += ` (${action.value.scheduled_duration} min)`
    }
    const count = showReminders.value ? action.value.reminders?.length || 0 : 0
    if (count) s += ` · ${count} reminder${count === 1 ? '' : 's'}`
    parts.push(s)
  }
  if (action.value?.start_date) {
    let s = formatDateTimeDisplay(action.value.start_date, action.value.start_time)
    parts.push(`Starts: ${s}`)
  }
  if (action.value?.due_date) {
    let s = formatDateTimeDisplay(action.value.due_date, action.value.due_time)
    parts.push(`Due: ${s}`)
  }
  return parts.join(' · ')
})

watch(error, (err) => {
  if (!err) return
  if (err?.status === 404) return
  const msg = typeof err === 'string' ? err : err.message ?? 'Unknown error'
  toaster.push(msg)
})

async function loadAction() {
  const data = await getAction(route.params.id)
  action.value = { ...data }

  currentPosition.value = Number(route.query.position) || 0
  totalItems.value = Number(route.query.total) || 1
}
undo.registerRefresh(loadAction)

// Silent re-read for a change made elsewhere; fields in edit keep their own editValue / dateEdit / editTags
async function liveReload() {
  const id = route.params.id
  try {
    const data = await apiClient.getAction(id)
    if (route.params.id !== id || navigating.value) return
    action.value = { ...data }
    await refreshPosition(data)
  } catch (err) {
    if (route.params.id === id && (err?.status === 404 || err?.status === 403)) {
      if (dialogItemId === id) mover.close()
      notFound.value = true
    }
  }
}

async function refreshPosition(data) {
  if (!hasPositionNav.value) return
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

const LIST_ENTITIES = new Set(['stuff', 'action', 'project', 'item'])

onLivePacket((changes) => {
  if (pageLoading.value || notFound.value || !action.value) return
  if (!changes || changes.some(c => c.entity === 'member' && c.id === sharedProjectId.value)) loadProjectMembers()
  if (!changes) return liveReload()
  const id = action.value.id
  const mine = changes.find(c => c.entity === 'action' && c.id === id)
  if (mine && ['trashed', 'converted', 'deleted'].includes(mine.change) && mine.tab === liveClient.tabId) return
  if (mine && ['trashed', 'converted'].includes(mine.change)) {
    showMoveDialog.value = showMoreMenu.value = false
    if (dialogItemId === id) mover.close()
  }
  if (mine?.change === 'trashed') return afterTrash(mine.actor === myUserId.value)
  if (mine?.change === 'converted') return navigateToNextOrPrev()
  const projectId = action.value.project?.id
  if (changes.some(c => LIST_ENTITIES.has(c.entity) || (c.entity === 'member' && c.id === projectId))) liveReload()
})

onMounted(async () => {
  try {
    // Track source for navigation
    fromSource.value = route.query.from || null

    await loadAction()

  } catch (err) {
    if (err?.status === 404) {
      notFound.value = true
    } else {
      toaster.push('Failed to load action')
      router.push({ name: 'next' })
    }
  } finally {
    pageLoading.value = false
  }
})

function goBack() {
  // Special cases with params
  if (fromProject.value) {
    router.push({ name: 'project-detail', params: { id: route.query.project_id } })
    return
  }
  if (fromRecurring.value) {
    router.push({ name: 'recurring-detail', params: { id: route.query.recurring_id } })
    return
  }
  // Lookup from source
  const mapped = fromSource.value && FROM_ROUTES[fromSource.value]
  if (mapped) {
    router.push({ name: mapped })
    return
  }
  // State-based fallback
  if (isCompleted.value) {
    router.push({ name: 'completed' })
  } else if (isSomeday.value) {
    router.push({ name: 'someday' })
  } else if (isWaiting.value) {
    router.push({ name: 'waiting-for' })
  } else {
    router.push({ name: 'next' })
  }
}

function goToProject() {
  if (!action.value?.project?.id) return
  router.push({ name: 'project-detail', params: { id: action.value.project.id } })
}

function goToNext() {
  router.push({ name: 'next' })
}

function goToRecurring() {
  if (!action.value?.recurring_parent_id) return
  router.push({ name: 'recurring-detail', params: { id: action.value.recurring_parent_id } })
}

function goToReview() {
  router.push({ name: 'review' })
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

  if (field === 'title' && (!newValue || newValue === action.value.title)) {
    editingField.value = null
    return
  }

  if (field === 'description' && newValue === (action.value.description || '')) {
    editingField.value = null
    return
  }

  const oldValue = action.value[field]
  action.value[field] = newValue
  savingField.value = field

  try {
    await updateAction(action.value.id, { title: action.value.title, description: action.value.description })
    editingField.value = null
  } catch (err) {
    action.value[field] = oldValue
    toaster.push(err.message || 'Failed to save changes')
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

function startTagEdit() {
  if (savingField.value) return
  editingField.value = 'tags'
  editTags.value = [...(action.value.tags || [])]
}

async function saveTags() {
  if (editingField.value !== 'tags' || savingField.value) return

  const newTags = [...editTags.value]
  const oldTags = action.value.tags || []

  // No change
  if (JSON.stringify(newTags) === JSON.stringify(oldTags)) {
    editingField.value = null
    return
  }

  action.value.tags = newTags
  savingField.value = 'tags'

  try {
    await updateAction(action.value.id, { title: action.value.title, tags: newTags })
    tagMdl.addToCache(newTags)
    editingField.value = null
  } catch (err) {
    action.value.tags = oldTags
    toaster.push(err.message || 'Failed to save tags')
  } finally {
    savingField.value = null
  }
}

async function onMoveTo(newState) {
  showMoveDialog.value = false
  const currentState = action.value.state || 'NEXT'
  if (newState === currentState) return
  const snapshot = { ...action.value }
  const itemId = action.value.id

  const stateLabels = {
    NEXT: 'Next Actions',
    TODAY: 'Today',
    WAITING: 'Waiting For',
    CALENDAR: 'Calendar',
    SOMEDAY: 'Someday',
    PROJECT: 'Projects',
    REFERENCE: 'Reference'
  }

  // Special handling for REFERENCE - transform action to file
  if (newState === 'REFERENCE') {
    actionLoading.value = 'move'
    try {
      await apiClient.transformActionToFile(action.value.id)
      statsModel().refreshStats()
      toaster.success(`"${truncateTitle(action.value.title)}" moved to Reference`)
      await navigateToNextOrPrev()
    } catch (err) {
      toaster.push(err.message || 'Failed to move to Reference')
    } finally {
      actionLoading.value = null
    }
    return
  }

  // Special handling for PROJECT - transform action to project
  if (newState === 'PROJECT') {
    dialogItemId = itemId
    const outcome = await mover.showOutcome()
    dialogItemId = null
    if (!outcome || action.value?.id !== itemId) return

    actionLoading.value = 'move'
    try {
      await apiClient.transformActionToProject(itemId, outcome)
      statsModel().refreshStats()
      toaster.success(`"${truncateTitle(action.value.title)}" converted to project`)
      await navigateToNextOrPrev()
    } catch (err) {
      toaster.push(err.message || 'Failed to convert to project')
    } finally {
      actionLoading.value = null
    }
    return
  }

  // Special handling for WAITING - need to prompt for waiting_for
  if (newState === 'WAITING') {
    dialogItemId = itemId
    const pick = await mover.showWaiting({
      waitingFor: action.value.waiting_for || ''
    })
    dialogItemId = null
    if (!pick || action.value?.id !== itemId) return // User cancelled, or the item left

    const newWaitingFor = pick.kind === 'connection' ? (pick.label || pick.email) : pick.value

    actionLoading.value = 'move'
    const oldState = action.value.state
    const oldWaitingFor = action.value.waiting_for
    const oldWaitingForUserId = action.value.waiting_for_user_id
    action.value.state = 'WAITING'
    action.value.waiting_for = newWaitingFor
    if (pick.kind === 'connection') action.value.waiting_for_user_id = pick.userId

    try {
      if (pick.kind === 'connection') {
        await delegateAction(itemId, pick.userId, pick.email)
      } else {
        await waitAction(itemId, pick.value)
      }
      statsModel().refreshStats()
      const title = truncateTitle(action.value.title)
      const message = `"${title}" moved to Waiting For`
      // DS12: delegating to a connection is not undoable
      if (pick.kind === 'connection') toaster.success(message)
      else undo.record({ op: 'move', item: snapshot, title, to: 'WAITING', message })
      await navigateToNextOrPrev()
    } catch (err) {
      action.value.state = oldState
      action.value.waiting_for = oldWaitingFor
      action.value.waiting_for_user_id = oldWaitingForUserId
      if (isNotConnection(err)) {
        toaster.push(notConnectionCopy.pickAgain(recipientLabel(err, pick.email)))
        refreshConnections()
      } else {
        toaster.push(err.message || 'Failed to move action')
      }
    } finally {
      actionLoading.value = null
    }
    return
  }

  // Special handling for CALENDAR - need to prompt for date
  if (newState === 'CALENDAR') {
    dialogItemId = itemId
    const scheduleData = await mover.showSchedule({
      date: action.value.scheduled_date || '',
      time: action.value.scheduled_time || null,
      duration: action.value.scheduled_duration || null
    })
    dialogItemId = null
    if (!scheduleData?.date || action.value?.id !== itemId) return // User cancelled, or the item left

    actionLoading.value = 'move'
    const oldState = action.value.state
    const oldScheduledDate = action.value.scheduled_date
    const oldScheduledTime = action.value.scheduled_time
    const oldScheduledDuration = action.value.scheduled_duration

    action.value.state = 'CALENDAR'
    action.value.scheduled_date = scheduleData.date
    action.value.scheduled_time = scheduleData.time
    action.value.scheduled_duration = scheduleData.duration

    try {
      await deferAction(itemId, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders)
      statsModel().refreshStats()
      const title = truncateTitle(action.value.title)
      undo.record({ op: 'move', item: snapshot, title, to: 'CALENDAR', message: `"${title}" moved to Calendar` })
      await navigateToNextOrPrev()
    } catch (err) {
      action.value.state = oldState
      action.value.scheduled_date = oldScheduledDate
      action.value.scheduled_time = oldScheduledTime
      action.value.scheduled_duration = oldScheduledDuration
      toaster.push(err.message || 'Failed to move action')
    } finally {
      actionLoading.value = null
    }
    return
  }

  actionLoading.value = 'move'
  const oldState = action.value.state
  const oldScheduledDate = action.value.scheduled_date
  const oldScheduledTime = action.value.scheduled_time
  const oldScheduledDuration = action.value.scheduled_duration
  const oldStartDate = action.value.start_date
  const oldStartTime = action.value.start_time
  action.value.state = newState

  try {
    // When leaving CALENDAR, clear scheduled/start dates first (due_date is preserved)
    if (currentState === 'CALENDAR' && newState !== 'CALENDAR') {
      await undeferAction(action.value.id)
      action.value.scheduled_date = null
      action.value.scheduled_time = null
      action.value.scheduled_duration = null
      action.value.start_date = null
      action.value.start_time = null
    }

    // Use appropriate API based on current state and destination
    if (currentState === 'SOMEDAY' && newState === 'TODAY') {
      await todayAction(action.value.id)
    } else if (currentState === 'SOMEDAY') {
      await activateAction(action.value.id)
    } else if (newState === 'TODAY') {
      await todayAction(action.value.id)
    } else if (newState === 'NEXT') {
      // If we already called undeferAction above (from CALENDAR), skip the redundant call
      if (currentState !== 'CALENDAR') {
        await undeferAction(action.value.id)
      }
    } else if (newState === 'SOMEDAY') {
      await apiClient.somedayAction(action.value.id)
    } else {
      await changeActionState(action.value.id, newState, action.value.title)
    }
    statsModel().refreshStats()
    const title = truncateTitle(action.value.title)
    undo.record({ op: 'move', item: snapshot, title, to: newState, message: `"${title}" moved to ${stateLabels[newState]}` })
    await navigateToNextOrPrev()
  } catch (err) {
    action.value.state = oldState
    action.value.scheduled_date = oldScheduledDate
    action.value.scheduled_time = oldScheduledTime
    action.value.scheduled_duration = oldScheduledDuration
    action.value.start_date = oldStartDate
    action.value.start_time = oldStartTime
    toaster.push(err.message || 'Failed to move action')
  } finally {
    actionLoading.value = null
  }
}

async function onGotIt() {
  actionLoading.value = 'unwait'
  const snapshot = { ...action.value }
  const oldState = action.value.state
  const oldWaitingFor = action.value.waiting_for
  const oldWaitingSince = action.value.waiting_since

  try {
    const result = await unwaitAction(action.value.id)
    action.value.state = result?.state || 'NEXT'
    action.value.waiting_for = null
    action.value.waiting_since = null
    statsModel().refreshStats()
    const stateLabel = action.value.state === 'CALENDAR' ? 'Calendar' : 'Next Actions'
    const title = truncateTitle(action.value.title)
    undo.record({ op: 'move', item: snapshot, title, to: action.value.state, message: `"${title}" moved to ${stateLabel}` })
    // Navigate back to waiting list since item is no longer there
    router.push({ name: 'waiting-for' })
  } catch (err) {
    action.value.state = oldState
    action.value.waiting_for = oldWaitingFor
    action.value.waiting_since = oldWaitingSince
    toaster.push(err.message || 'Failed to move action')
  } finally {
    actionLoading.value = null
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString()
}

async function onAssignToMe() {
  if (!canAssign.value) return
  assignLoading.value = true
  try {
    const data = await assignAction(action.value.id)
    action.value.assigned_to = data?.assigned_to || myUserId.value
    action.value.assigned_to_email = auth.currentUser.value?.email || action.value.assigned_to_email
    toaster.success('Action assigned to you')
  } catch (err) {
    const status = err?.status || err?.response?.status
    if (status === 409) toaster.push('This action was just claimed by another member.')
    else if (status === 403) toaster.push('You cannot claim actions on this project.')
    else toaster.push('Failed to claim action.')
  } finally {
    assignLoading.value = false
  }
}

async function onUnassignMine() {
  if (!isAssignedToMe.value) return
  unassignLoading.value = true
  try {
    await unassignAction(action.value.id)
    action.value.assigned_to = null
    action.value.assigned_to_email = null
    toaster.success('Action returned to backlog')
  } catch (err) {
    toaster.push(err.message || 'Failed to unassign action.')
  } finally {
    unassignLoading.value = false
  }
}

// Date section functions
function toggleDatesSection() {
  datesExpanded.value = !datesExpanded.value
}

function formatSmartDate(date) {
  if (!date) return ''
  const d = new Date(date + 'T00:00:00')
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diff = Math.round((target - today) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  const opts = { month: 'short', day: 'numeric' }
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('en-US', opts)
}

function formatTimeStr(time) {
  if (!time) return ''
  const [h, m] = time.split(':')
  const hour = parseInt(h)
  const is12h = settings.getCalendarSettings().timeFormat === '12h'
  if (is12h) {
    const ampm = hour >= 12 ? 'PM' : 'AM'
    return `${hour % 12 || 12}:${m} ${ampm}`
  }
  return `${String(hour).padStart(2, '0')}:${m}`
}

function formatDateTimeDisplay(date, time) {
  if (!date) return null
  const dateStr = formatSmartDate(date)
  if (time) return `${dateStr} at ${formatTimeStr(time)}`
  return dateStr
}

function formatWaitingDuration(waitingSince) {
  if (!waitingSince) return ''
  const since = new Date(waitingSince)
  const now = new Date()
  const diffMs = now - since
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'since today'
  if (diffDays === 1) return 'for 1 day'
  if (diffDays < 7) return `for ${diffDays} days`
  if (diffDays < 14) return 'for 1 week'
  const weeks = Math.floor(diffDays / 7)
  if (diffDays < 30) return `for ${weeks} weeks`
  const months = Math.floor(diffDays / 30)
  if (months === 1) return 'for 1 month'
  return `for ${months} months`
}

function startScheduledEdit() {
  if (savingField.value) return
  editingField.value = 'scheduled'

  dateEdit.value = {
    date: action.value.scheduled_date || toDateStr(new Date()),
    time: action.value.scheduled_time || null,
    duration: action.value.scheduled_duration || null
  }

  nextTick(() => {
    scheduledDateInput.value?.focus()
  })
}

async function saveScheduledField() {
  if (editingField.value !== 'scheduled' || savingField.value) return

  const newDate = dateEdit.value.date || null
  const newTime = dateEdit.value.time || null
  const duration = dateEdit.value.duration || null

  if (!newDate) {
    await clearScheduledField()
    return
  }

  const oldScheduledDate = action.value.scheduled_date
  const oldScheduledTime = action.value.scheduled_time
  const oldScheduledDuration = action.value.scheduled_duration
  const oldState = action.value.state

  // Update local state optimistically
  action.value.scheduled_date = newDate
  action.value.scheduled_time = newTime
  action.value.scheduled_duration = newTime ? duration : null
  action.value.state = 'CALENDAR'

  savingField.value = 'scheduled'

  try {
    await deferAction(action.value.id, 'scheduled', newDate, newTime, duration)
    statsModel().refreshStats()
    editingField.value = null
    refreshReminders()
  } catch (err) {
    action.value.scheduled_date = oldScheduledDate
    action.value.scheduled_time = oldScheduledTime
    action.value.scheduled_duration = oldScheduledDuration
    action.value.state = oldState
    toaster.push(err.message || 'Failed to save scheduled date')
  } finally {
    savingField.value = null
  }
}

async function clearScheduledField() {
  if (savingField.value) return

  const oldScheduledDate = action.value.scheduled_date
  const oldScheduledTime = action.value.scheduled_time
  const oldScheduledDuration = action.value.scheduled_duration
  const oldState = action.value.state

  action.value.scheduled_date = null
  action.value.scheduled_time = null
  action.value.scheduled_duration = null
  action.value.state = 'NEXT'

  savingField.value = 'scheduled'

  try {
    await undeferAction(action.value.id)
    statsModel().refreshStats()
    editingField.value = null
    dateEdit.value = { date: '', time: null, duration: null }
    refreshReminders()
  } catch (err) {
    action.value.scheduled_date = oldScheduledDate
    action.value.scheduled_time = oldScheduledTime
    action.value.scheduled_duration = oldScheduledDuration
    action.value.state = oldState
    toaster.push(err.message || 'Failed to clear scheduled date')
  } finally {
    savingField.value = null
  }
}

function startRemindersEdit() {
  if (savingField.value) return
  editingField.value = 'reminders'
  editReminders.value = (action.value.reminders || []).map(r => ({ ...r }))
}

// The server moves, converts or drops reminders with the schedule: show what it kept
async function refreshReminders() {
  const id = action.value?.id
  if (!id) return
  try {
    const data = await apiClient.getAction(id)
    if (action.value?.id === id) action.value.reminders = data.reminders || []
  } catch { /* the live re-read catches up */ }
}

async function saveReminders() {
  if (editingField.value !== 'reminders' || savingField.value) return
  savingField.value = 'reminders'
  try {
    await apiClient.updateAction(action.value.id, { reminders: toWriteReminders(editReminders.value) })
    await refreshReminders()
    editingField.value = null
  } catch (err) {
    toaster.push(err?.fromServer ? err.message : 'Couldn\'t save your reminders. Check your connection and try again.')
  } finally {
    savingField.value = null
  }
}

function startStartEdit() {
  if (savingField.value) return
  editingField.value = 'start_date'

  dateEdit.value = {
    date: action.value.start_date || toDateStr(new Date()),
    time: action.value.start_time || null,
    duration: null
  }

  nextTick(() => {
    startDateInput.value?.focus()
  })
}

async function saveStartField() {
  if (editingField.value !== 'start_date' || savingField.value) return

  const newDate = dateEdit.value.date || null
  const newTime = dateEdit.value.time || null

  if (!newDate) {
    await clearStartField()
    return
  }

  const oldStartDate = action.value.start_date
  const oldStartTime = action.value.start_time
  const oldState = action.value.state

  action.value.start_date = newDate
  action.value.start_time = newTime
  action.value.state = 'CALENDAR'

  savingField.value = 'start_date'

  try {
    await deferAction(action.value.id, 'start', newDate, newTime)
    statsModel().refreshStats()
    editingField.value = null
  } catch (err) {
    action.value.start_date = oldStartDate
    action.value.start_time = oldStartTime
    action.value.state = oldState
    toaster.push(err.message || 'Failed to save start date')
  } finally {
    savingField.value = null
  }
}

async function clearStartField() {
  if (savingField.value) return

  const oldStartDate = action.value.start_date
  const oldStartTime = action.value.start_time
  const oldState = action.value.state

  action.value.start_date = null
  action.value.start_time = null
  action.value.state = 'NEXT'

  savingField.value = 'start_date'

  try {
    await undeferAction(action.value.id)
    statsModel().refreshStats()
    editingField.value = null
    dateEdit.value = { date: '', time: null, duration: null }
  } catch (err) {
    action.value.start_date = oldStartDate
    action.value.start_time = oldStartTime
    action.value.state = oldState
    toaster.push(err.message || 'Failed to clear start date')
  } finally {
    savingField.value = null
  }
}

function startDateEdit(field) {
  if (savingField.value) return
  editingField.value = field
  const timeField = field.replace('_date', '_time')
  const existingTime = action.value[timeField] || ''
  dateEdit.value = {
    date: action.value[field] || toDateStr(new Date()),
    time: existingTime || null,
    duration: null
  }
  nextTick(() => {
    dueDateInput.value?.focus()
  })
}

async function saveDateField(field) {
  if (editingField.value !== field || savingField.value) return

  const newDate = dateEdit.value.date || null
  const newTime = dateEdit.value.time || null

  // If no date, this is a clear operation
  if (!newDate) {
    await clearDateField(field)
    return
  }

  // Only handle due_date for now
  if (field !== 'due_date') return

  const oldDate = action.value.due_date
  const oldTime = action.value.due_time

  // Update local state optimistically
  action.value.due_date = newDate
  action.value.due_time = newTime
  savingField.value = field

  try {
    await setDueDate(action.value.id, newDate, newTime)
    statsModel().refreshStats()
    editingField.value = null
  } catch (err) {
    action.value.due_date = oldDate
    action.value.due_time = oldTime
    toaster.push(err.message || 'Failed to save due date')
  } finally {
    savingField.value = null
  }
}

async function clearDateField(field) {
  if (savingField.value) return

  // Only handle due_date for now
  if (field !== 'due_date') return

  const oldDate = action.value.due_date
  const oldTime = action.value.due_time

  // Update local state optimistically
  action.value.due_date = null
  action.value.due_time = null
  savingField.value = field

  try {
    await clearDueDate(action.value.id)
    statsModel().refreshStats()
    editingField.value = null
    dateEdit.value = { date: '', time: null, duration: null }
  } catch (err) {
    action.value.due_date = oldDate
    action.value.due_time = oldTime
    toaster.push(err.message || 'Failed to clear due date')
  } finally {
    savingField.value = null
  }
}

// Navigation functions
function positionGetter() {
  if (fromCompleted.value) return apiClient.getCompletedByPosition
  if (fromSomeday.value) return apiClient.getSomedayByPosition
  if (fromWaiting.value) return apiClient.getWaitingByPosition
  if (isToday.value) return apiClient.getTodayActionByPosition
  return apiClient.getActionByPosition
}

async function navigateToPosition(position) {
  if (navigating.value) return
  if (position < 0 || position >= totalItems.value) return

  navigating.value = true
  try {
    const data = await positionGetter()(position)

    // Mixed-type lists - redirect if type changed
    if (fromMixedList.value && data.type !== 'ACTION') {
      const query = { position: data.position, total: data.total_items || totalItems.value, from: fromSource.value }
      const name = data.type === 'STUFF' ? 'stuff-detail' : 'project-detail'
      router.replace({ name, params: { id: data.id }, query })
      return
    }

    action.value = { ...data }
    currentPosition.value = data.position
    if (typeof data.total_items === 'number') {
      totalItems.value = data.total_items
    }
    router.replace({
      name: 'action-detail',
      params: { id: data.id },
      query: { position: data.position, total: totalItems.value, from: fromSource.value }
    })
  } catch {
    toaster.push('Failed to load action')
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

function truncateTitle(title, maxLen = 30) {
  if (!title || title.length <= maxLen) return title
  return title.slice(0, maxLen).trim() + '…'
}

async function onMarkDone() {
  actionLoading.value = 'done'
  const title = truncateTitle(action.value.title)
  try {
    await completeAction(action.value.id)
    undo.record({ op: 'complete', item: action.value, title, message: `"${title}" completed` })
    await navigateToNextOrPrev()
  } catch (err) {
    toaster.push(err.message || 'Failed to complete action')
  } finally {
    actionLoading.value = null
  }
}

async function navigateToNextOrPrev() {
  const newTotal = totalItems.value - 1
  // Determine back route from source, then state-based fallback
  let backRoute = (fromSource.value && FROM_ROUTES[fromSource.value]) || null
  if (!backRoute) {
    if (isCompleted.value) backRoute = 'completed'
    else if (isSomeday.value) backRoute = 'someday'
    else if (isWaiting.value) backRoute = 'waiting-for'
    else backRoute = 'next'
  }

  // For sources without position-based lists, just go back
  if (NO_POSITION_SOURCES.includes(fromSource.value)) {
    if (fromProject.value) {
      router.push({ name: 'project-detail', params: { id: route.query.project_id } })
    } else if (fromRecurring.value) {
      router.push({ name: 'recurring-detail', params: { id: route.query.recurring_id } })
    } else {
      router.push({ name: backRoute })
    }
    return
  }

  if (newTotal <= 0) {
    router.push({ name: backRoute })
    return
  }

  const nextPos = currentPosition.value >= newTotal ? newTotal - 1 : currentPosition.value

  try {
    const data = await positionGetter()(nextPos)

    // Mixed-type lists - redirect if type changed
    if (fromMixedList.value && data.type !== 'ACTION') {
      const query = { position: data.position, total: data.total_items ?? newTotal, from: fromSource.value }
      const name = data.type === 'STUFF' ? 'stuff-detail' : 'project-detail'
      router.replace({ name, params: { id: data.id }, query })
      return
    }

    action.value = { ...data }
    currentPosition.value = data.position
    totalItems.value = data.total_items ?? newTotal
    router.replace({
      name: 'action-detail',
      params: { id: data.id },
      query: { position: data.position, total: totalItems.value, from: fromSource.value }
    })
  } catch {
    router.push({ name: backRoute })
  }
}

async function onTrash() {
  actionLoading.value = 'trash'
  try {
    await trashAction(action.value.id)
    await afterTrash(true)
  } catch (err) {
    toaster.push(err.message || 'Failed to move action to trash')
  } finally {
    actionLoading.value = null
  }
}

// Also runs for a trash made elsewhere: the toast only for the user's own change
async function afterTrash(withToast) {
  if (withToast) {
    const title = truncateTitle(action.value.title)
    undo.record({ op: 'trash', item: action.value, title, message: `"${title}" moved to trash` })
  }
  if (isSomeday.value) {
    router.push({ name: 'someday' })
  } else {
    await navigateToNextOrPrev()
  }
}

async function onUndo() {
  actionLoading.value = 'undo'
  const title = truncateTitle(action.value.title)
  try {
    await apiClient.uncompleteAction(action.value.id)
    statsModel().refreshStats()
    toaster.success(isProjectShared.value ? `"${title}" restored` : `"${title}" restored to next actions`)
    router.push({ name: 'completed' })
  } catch (err) {
    toaster.push(err.message || 'Failed to restore action')
  } finally {
    actionLoading.value = null
  }
}

async function onActivate() {
  actionLoading.value = 'activate'
  const title = truncateTitle(action.value.title)
  try {
    await apiClient.activateAction(action.value.id)
    statsModel().refreshStats()
    const message = isProjectShared.value ? `"${title}" moved to the project backlog` : `"${title}" moved to Next Actions`
    undo.record({ op: 'move', item: action.value, title, to: 'NEXT', message })
    router.push({ name: 'someday' })
  } catch (err) {
    toaster.push(err.message || 'Failed to activate action')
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

/* ── Meta (State) ── */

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
  width: 28px;
  height: 28px;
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

/* ── Recurring badge ── */
.detail-recurring-badge {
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

.detail-recurring-badge:hover {
  color: var(--color-link-hover);
  border-color: var(--color-text-tertiary);
}

.detail-recurring-icon {
  flex-shrink: 0;
}

.detail-review-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  margin: 6px 0 0 32px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  color: var(--color-link-text);
  cursor: pointer;
}

.detail-review-badge:hover {
  color: var(--color-link-hover);
  border-color: var(--color-text-tertiary);
}

.detail-review-badge__icon {
  width: 16px;
  height: 16px;
  padding: 2px;
  box-sizing: border-box;
  flex-shrink: 0;
}

/* ── Action buttons ── */
.detail-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 24px 16px 32px; /* 42px icon + 8px gap */
}

.detail-actions > * {
  flex-shrink: 0;
}

.detail-more-icon {
  width: 16px;
  height: 16px;
}

.detail-view-only {
  padding: 16px 24px 16px 32px;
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

.detail-section-content--disabled {
  color: var(--color-text-tertiary);
  font-style: italic;
  cursor: default;
  opacity: 0.6;
}

.detail-section-content--disabled:hover {
  background: none;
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

/* ── Collapsible section header ── */
.detail-section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 0;
  border-radius: 4px;
}

.detail-section-header:hover {
  background: var(--color-bg-secondary);
}

.detail-section-header .detail-section-label {
  margin-bottom: 0;
  cursor: pointer;
}

.detail-section-toggle {
  color: var(--color-text-tertiary);
  margin-left: auto;
}

.detail-section-content--inline {
  min-height: auto;
  padding: 0;
  border: none;
}

.detail-section-content--inline:hover {
  background: none;
}

/* ── Date grid ── */
.detail-dates-grid {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-top: 16px;
  padding-bottom: 4px;
}

.detail-date-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-date-label {
  color: var(--color-text-secondary);
}

.detail-date-edit-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-input {
  color: var(--color-text-primary);
  padding: 8px 12px;
  border: 1px solid var(--color-input-border);
  border-radius: 6px;
  background: var(--color-bg-primary);
}

.detail-input:focus {
  border-color: var(--color-input-border-focus);
  box-shadow: var(--shadow-focus-ring);
  outline: none;
}

.detail-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.detail-date-row .detail-section-actions {
  margin-top: 4px;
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


/* ── Dropdown styles ── */
.dropdown-divider {
  height: 1px;
  margin: 4px 0;
  background: var(--color-border-light);
}

.dropdown-item--danger {
  color: var(--color-danger);
}

.dropdown-item--danger:hover {
  background: var(--color-danger-bg-subtle);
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

  .detail-actions .base-btn {
    min-height: var(--touch-target-min);
  }

  .detail-view-only {
    padding: 12px 16px 12px 32px;
  }

  .detail-section-area {
    padding: 12px 16px 12px 32px;
  }

  .detail-metadata {
    padding: 12px 16px 16px 32px;
  }

  .detail-input {
    width: 100%;
  }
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

/* ── Waiting For section ── */
.detail-waiting-for {
  color: var(--color-text-primary);
}

.detail-waiting-since {
  color: var(--color-text-tertiary);
  margin-left: 8px;
}

.detail-waiting-since::before {
  content: '·';
  margin-right: 8px;
}

/* ── Project link ── */
.detail-project-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-link-text);
  cursor: pointer;
  padding: 4px 0;
  border-radius: 4px;
}

.detail-project-link:hover {
  color: var(--color-link-hover);
  text-decoration: underline;
}

.detail-project-link__icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

/* ── Shared project additions ── */

.detail-assignee-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0 0;
  padding: 4px 10px;
  background: var(--color-bg-secondary);
  border-radius: 9999px;
  color: var(--color-text-secondary);
  width: fit-content;
  max-width: 100%;
  box-sizing: border-box;
}

/* One-line person: the email ellipsizes first, then the name */
.detail-assignee-chip__text {
  display: flex;
  min-width: 0;
  white-space: nowrap;
}

.detail-assignee-chip__name {
  flex-shrink: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail-assignee-chip__email {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--color-text-tertiary);
}

.detail-person-email {
  display: block;
  color: var(--color-text-tertiary);
  overflow-wrap: anywhere;
}

.detail-assignee-chip__unassigned {
  color: var(--color-text-tertiary);
  font-style: italic;
}

.detail-reminders {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-reminder-status {
  color: var(--color-text-tertiary);
}

.detail-tag-private-hint {
  margin-left: 8px;
  color: var(--color-text-tertiary);
  font-weight: 400;
  font-style: italic;
}
</style>
