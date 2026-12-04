<template>
  <aside class="sidebar">
    <nav ref="scrollRef" class="sidebar-nav auto-scrollbar" :class="{ scrolling }">

      <ContextFilter />

      <!-- ENGAGE -->
      <div class="sidebar-section-label">Engage</div>

      <SidebarMenuItem
          label="Dashboard"
          :to="{ name: 'engage' }"
          data-testid="sidebar-dashboard"
      >
        <template #icon><EngageIcon :overdue="(stats?.next?.overdue ?? 0) + (stats?.today?.overdue ?? 0) + (stats?.calendar?.overdue ?? 0) + (stats?.waiting?.overdue ?? 0) > 0"/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Today"
          :to="{ name: 'today' }"
          :count="stats?.today?.count"
          :accept-drop="['stuff', 'action', 'project', 'someday', 'completed']"
          @drop="onDropToToday"
      >
        <template #icon><TodayIcon :overdue="stats?.today?.overdue > 0"/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Next Action"
          :to="{ name: 'next' }"
          :count="stats?.next?.count"
          :accept-drop="['stuff', 'action', 'project', 'someday', 'completed', 'reference']"
          @drop="onDropToNextAction"
      >
        <template #icon><NextIcon :overdue="stats?.next?.overdue > 0"/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Calendar"
          :to="{ name: 'calendar' }"
          :count="stats?.calendar?.count"
          :accept-drop="['stuff', 'action', 'project', 'someday', 'completed']"
          @drop="onDropToCalendar"
      >
        <template #icon><CalendarIcon :overdue="stats?.calendar?.overdue > 0"/></template>
      </SidebarMenuItem>

      <!-- ORGANIZE -->
      <div class="sidebar-section-label">Organize</div>

      <SidebarMenuItem
          label="Inbox"
          :to="{ name: 'inbox' }"
          :count="stats?.inbox?.count"
          :accept-drop="['someday', 'completed', 'reference']"
          @drop="onDropToInbox"
      >
        <template #icon><InboxIcon/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Projects"
          :to="{ name: 'projects' }"
          :active-for="['project-templates', 'project-template-detail']"
          :count="stats?.projects?.count"
          :accept-drop="['stuff', 'action', 'someday', 'completed', 'reference']"
          @drop="onDropToProjects"
      >
        <template #icon><ProjectsIcon :stalled="stats?.projects?.empty > 0"/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Waiting For"
          :to="{ name: 'waiting-for' }"
          :count="stats?.waiting?.count"
          :accept-drop="['stuff', 'action', 'project', 'someday', 'completed']"
          @drop="onDropToWaitingFor"
      >
        <template #icon><WaitingIcon :overdue="stats?.waiting?.overdue > 0"/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Someday / Maybe"
          :to="{ name: 'someday' }"
          :count="stats?.someday?.count"
          :accept-drop="['stuff', 'action', 'project', 'completed']"
          @drop="onDropToSomeday"
      >
        <template #icon><SomedayIcon/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Reference"
          :to="{ name: 'reference' }"
          :badge="referenceLabel"
          :accept-drop="['stuff', 'action', 'project']"
          @drop="onDropToReference"
      >
        <template #icon><ReferenceIcon/></template>
      </SidebarMenuItem>

      <!-- REFLECT -->
      <div v-if="settingsMdl.state.reviewEnabled || settingsMdl.state.horizonsEnabled" class="sidebar-section-label">Reflect</div>

      <SidebarMenuItem
          v-if="settingsMdl.state.reviewEnabled"
          label="Review"
          :to="{ name: 'review' }"
          :badge="reviewBadge"
          :badge-color="reviewBadgeColor"
      >
        <template #icon><ReviewIcon/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          v-if="settingsMdl.state.horizonsEnabled"
          label="Horizons"
          :to="{ name: 'horizons' }"
          data-testid="sidebar-horizons"
      >
        <template #icon><HorizonIcon/></template>
      </SidebarMenuItem>

      <!-- TEAM -->
      <div class="sidebar-section-label">Team</div>

      <SidebarMenuItem
          label="Connections"
          :to="{ name: 'connections' }"
          :count="connections.networkCount.value"
      >
        <template #icon><ConnectionsIcon :pending="connections.pendingReceivedCount.value > 0"/></template>
      </SidebarMenuItem>

      <!-- ARCHIVE -->
      <div class="sidebar-section-label">Archive</div>

      <SidebarMenuItem
          label="Completed"
          :to="{ name: 'completed' }"
          :accept-drop="['stuff', 'action', 'project', 'someday']"
          @drop="onDropToCompleted"
      >
        <template #icon><CompletedIcon/></template>
      </SidebarMenuItem>

      <SidebarMenuItem
          label="Trash"
          :to="{ name: 'trash' }"
          :count="stats?.trash?.count"
          :accept-drop="['stuff', 'action', 'project', 'someday', 'completed']"
          @drop="onDropToTrash"
      >
        <template #icon><TrashIcon/></template>
      </SidebarMenuItem>

    </nav>

    <div class="sidebar-footer">

      <button
          v-if="auth.currentUser.value"
          type="button"
          class="sidebar-user"
          :class="{ 'sidebar-user--active': route.path.startsWith('/settings') }"
          data-testid="sidebar-user"
          title="Settings"
          @click="router.push({ name: 'settings' })"
      >
        <UserAvatar :email="auth.currentUser.value.email" :name="auth.currentUser.value.name" :picture-url="auth.currentUser.value.picture_url" :size="32" />
        <span class="sidebar-user__info">
          <span v-if="auth.currentUser.value.name" class="text-label sidebar-user__name">{{ auth.currentUser.value.name }}</span>
          <span v-if="auth.currentUser.value.name" class="text-footnote sidebar-user__email">{{ auth.currentUser.value.email }}</span>
          <span v-else class="text-label sidebar-user__email">{{ auth.currentUser.value.email }}</span>
        </span>
        <SettingsIcon class="sidebar-user__gear" />
      </button>

    </div>
  </aside>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { authModel } from "../scripts/core/authModel.js";
import { errorModel } from "../scripts/core/errorModel.js";
import { confirmModel } from "../scripts/core/confirmModel.js";
import { stuffModel } from "../scripts/models/stuffModel.js";
import { nextActionModel } from "../scripts/models/nextActionModel.js";
import { todayModel } from "../scripts/models/todayModel.js";
import { waitingModel } from "../scripts/models/waitingModel.js";
import { somedayModel } from "../scripts/models/somedayModel.js";
import { calendarModel } from "../scripts/models/calendarModel.js";
import { moveModel } from "../scripts/models/moveModel.js";
import { dragModel } from "../scripts/models/dragModel.js";
import { undoModel } from "../scripts/core/undoModel.js";
import { statsModel } from "../scripts/models/statsModel.js";
import { projectModel } from "../scripts/models/projectModel.js";
import { completedModel } from "../scripts/models/completedModel.js";
import { overdueModel } from "../scripts/models/overdueModel.js";
import { trashModel } from "../scripts/models/trashModel.js";
import apiClient from "../scripts/core/apiClient.js";
import { isNotConnection, recipientLabel, refreshConnections, notConnectionCopy } from "../scripts/core/notConnection.js";
import { useRouter, useRoute } from "vue-router";

import SidebarMenuItem from "./SidebarMenuItem.vue";
import ContextFilter from "./ContextFilter.vue";
import UserAvatar from "./UserAvatar.vue";
import NextIcon from "../assets/NextIcon.vue";
import CalendarIcon from "../assets/CalendarIcon.vue";
import TodayIcon from "../assets/TodayIcon.vue";
import InboxIcon from "../assets/InboxIcon.vue";
import ProjectsIcon from "../assets/ProjectsIcon.vue";
import SomedayIcon from "../assets/SomedayIcon.vue";
import WaitingIcon from "../assets/WaitingIcon.vue";
import ReferenceIcon from "../assets/ReferenceIcon.vue";
import CompletedIcon from "../assets/CompletedIcon.vue";
import TrashIcon from "../assets/TrashIcon.vue";
import SettingsIcon from "../assets/SettingsIcon.vue";
import ReviewIcon from "../assets/ReviewIcon.vue";
import HorizonIcon from "../assets/HorizonIcon.vue";
import EngageIcon from "../assets/EngageIcon.vue";
import ConnectionsIcon from "../assets/ConnectionsIcon.vue";
import { reviewModel } from "../scripts/models/reviewModel.js";
import { settingsModel } from "../scripts/models/settingsModel.js";
import { engageModel } from "../scripts/models/engageModel.js";
import { connectionModel } from "../scripts/models/connectionModel.js";
import { truncateTitle } from "../scripts/core/textUtils.js";
import { onLivePacket } from "../scripts/core/liveClient.js";
import { isHoldable, HOLD_LEAVE_MS } from "../scripts/core/rowHold.js";
import { useAutoHideScrollbar } from "../scripts/core/useAutoHideScrollbar.js";

const scrollRef = ref(null);
const { scrolling } = useAutoHideScrollbar(scrollRef);

const auth = authModel();
const toaster = errorModel();
const confirm = confirmModel();
const mover = moveModel();

// The dropped item a dialog is open for, and that dialog's close; it closes when the item leaves (live)
let dialogFor = null;
onLivePacket((changes) => {
  const f = dialogFor;
  if (f && changes?.some((c) => c.id === f.id && ["trashed", "completed", "converted", "deleted"].includes(c.change))) f.close();
});
const drag = dragModel();
const undo = undoModel();
const { items: stuffItems, loadStuff } = stuffModel();
const nextActions = nextActionModel();
const todayActions = todayModel();
const { items: actionItems, loadActions: loadNextActions, held: nextHeld } = nextActions;
const { items: todayItems, loadActions: loadTodayActions, held: todayHeld } = todayActions;
const { items: waitingItems, loadWaiting } = waitingModel();
const { items: somedayItems, loadSomeday } = somedayModel();
const { items: calendarItems } = calendarModel();
const { items: projectItems, loadProjects } = projectModel();
const { items: completedItems, loadCompleted } = completedModel();
const { items: overdueItems, loadItems: loadOverdue } = overdueModel();
const { items: trashItems, loadTrash } = trashModel();
const { stats, loadStats, refreshStats } = statsModel();
const engage = engageModel();
const connections = connectionModel();

function refreshAfterDrop(skipModel) {
  refreshStats()
  if (engage.loaded.value) {
    engage.loadDashboard().catch(() => {})
  }
  // Reload all loaded list models to backfill removed items
  if (stuffItems.value.length)    loadStuff({ reset: true }).catch(() => {})
  // A list whose drop went through its hold already re-read itself (rowHold.js)
  if (actionItems.value.length && skipModel !== nextActions) loadNextActions({ reset: true }).catch(() => {})
  if (todayItems.value.length && skipModel !== todayActions) loadTodayActions({ reset: true }).catch(() => {})
  if (waitingItems.value.length)  loadWaiting({ reset: true }).catch(() => {})
  if (somedayItems.value.length)  loadSomeday({ reset: true }).catch(() => {})
  if (projectItems.value.length)  loadProjects({ reset: true }).catch(() => {})
  if (completedItems.value.length) loadCompleted({ reset: true }).catch(() => {})
  if (overdueItems.value.length)  loadOverdue({ reset: true }).catch(() => {})
  if (trashItems.value.length)    loadTrash({ reset: true }).catch(() => {})
}
const router = useRouter();
const route = useRoute();
const { daysSinceReview } = reviewModel();
const settingsMdl = settingsModel();



const reviewBadge = computed(() => {
  const days = daysSinceReview.value;
  if (days === null || days < 1) return null;
  return `${days}d`;
});

const reviewBadgeColor = computed(() => {
  const days = daysSinceReview.value;
  if (days >= 14) return 'var(--color-danger)';
  if (days >= 7) return 'var(--color-review)';
  return null;
});

onMounted(() => {
  loadStats()
  if (!connections.loaded.value) connections.loadAll().catch(() => {})
});

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let val = bytes;
  while (val >= 1024 && i < units.length - 1) { val /= 1024; i++; }
  return `${val < 10 ? val.toFixed(1) : Math.round(val)} ${units[i]}`;
}

const referenceLabel = computed(() => {
  if (!stats.value?.reference) return null;
  const used = formatBytes(stats.value.reference.used_bytes);
  const quota = formatBytes(stats.value.reference.quota_bytes);
  return `${used} / ${quota}`;
});

const SOURCE_TYPES = { stuff: 'STUFF', action: 'ACTION', project: 'PROJECT' };

// The drag payload is trimmed; Undo needs the full row (position, dates, waiting details)
function rowOf(data) {
  const dragged = drag.state.draggedItem;
  const row = dragged?.id === data.id ? dragged : data;
  return { ...row, type: row.type || SOURCE_TYPES[data.sourceType] };
}

function recordDrop(op, row, message, to = null) {
  // DS17: Overdue / Engage rows don't carry their own list's position
  const reorder = !['overdue', 'engage'].includes(router.currentRoute.value.name);
  undo.record({ op, item: row, title: truncateTitle(row.title), message, to, reorder });
}

// A project's active action dropped from Next / Today keeps its row until the promoted action takes it (rowHold.js)
function heldDrop(data) {
  if (data.sourceType !== 'action') return null;
  const name = router.currentRoute.value.name;
  const model = name === 'next' ? nextActions : name === 'today' ? todayActions : null;
  const row = model?.items.value.find((i) => i.id === data.id);
  return isHoldable(row) ? { model, row } : null;
}

async function dropOp(h, kind, op) {
  if (!h) return op();
  h.model.hold(h.row.id, kind);
  if (kind === 'complete') h.row.checked = true;
  try {
    await Promise.all([op(), new Promise((r) => setTimeout(r, HOLD_LEAVE_MS[kind]))]);
  } catch (err) {
    h.model.unhold(h.row.id);
    if (kind === 'complete') h.row.checked = false;
    throw err;
  }
}

async function confirmAndTransformProjectToAction(id) {
  dialogFor = { id, close: confirm.close };
  const confirmed = await confirm.show({
    title: 'Convert to Action',
    message: 'Converting this project to an action will trash its backlog actions. Continue?',
    confirmText: 'Convert',
    cancelText: 'Cancel'
  });
  dialogFor = null;
  if (!confirmed) return null;
  return apiClient.transformProjectToAction(id);
}

async function onDropToInbox(data) {
  const row = rowOf(data);
  try {
    if (data.sourceType === 'someday' && data.type === 'STUFF') {
      await apiClient.activateStuff(data.id);
      removeFromSource(data);
      recordDrop('move', row, `"${truncateTitle(data.title)}" moved to Inbox`, 'INBOX');
      refreshAfterDrop();
      return;
    } else if (data.sourceType === 'completed' && data.type === 'STUFF') {
      await apiClient.uncompleteStuff(data.id);
    } else if (data.sourceType === 'reference' && data.source_type === 1) {
      await apiClient.transformFileToOriginal(data.id, 'stuff');
    } else {
      return;
    }
    removeFromSource(data);
    toaster.success(`"${truncateTitle(data.title)}" moved to Inbox`);
    refreshAfterDrop();
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToNextAction(data) {
  const row = rowOf(data);
  let undoable = false;
  try {
    if (data.sourceType === 'stuff') {
      await apiClient.clarifyToAction(data.id, {
        title: data.title,
        description: data.description || ''
      });
    } else if (data.sourceType === 'action') {
      if (data.state === 'NEXT') return;
      await apiClient.undeferAction(data.id);
      undoable = true;
    } else if (data.sourceType === 'project') {
      const result = await confirmAndTransformProjectToAction(data.id);
      if (!result) return;
    } else if (data.sourceType === 'someday') {
      if (data.type === 'STUFF') {
        await apiClient.clarifyToAction(data.id, { title: data.title, description: data.description || '' });
        removeFromSource(data);
        toaster.success(`"${truncateTitle(data.title)}" moved to Next Actions`);
        refreshAfterDrop();
        return;
      } else if (data.type === 'ACTION') {
        await apiClient.activateAction(data.id);
        undoable = true;
      } else if (data.type === 'PROJECT') {
        const result = await confirmAndTransformProjectToAction(data.id);
        if (!result) return;
      } else return;
    } else if (data.sourceType === 'completed') {
      if (data.type === 'STUFF') {
        await apiClient.clarifyToAction(data.id, { title: data.title, description: data.description || '' });
        removeFromSource(data);
        toaster.success(`"${truncateTitle(data.title)}" moved to Next Actions`);
        refreshAfterDrop();
        return;
      } else if (data.type === 'ACTION') {
        await apiClient.uncompleteAction(data.id);
      } else if (data.type === 'PROJECT') {
        const result = await confirmAndTransformProjectToAction(data.id);
        if (!result) return;
      } else return;
    } else if (data.sourceType === 'reference' && data.source_type === 2) {
      await apiClient.transformFileToOriginal(data.id, 'action');
    } else {
      return;
    }
    removeFromSource(data);
    const message = `"${truncateTitle(data.title)}" moved to Next Actions`;
    if (undoable) recordDrop('move', row, message, 'NEXT');
    else toaster.success(message);
    refreshAfterDrop();
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToProjects(data) {
  const row = rowOf(data);
  // Reference file with source_type=3 → transform back to project
  if (data.sourceType === 'reference' && data.source_type === 3) {
    try {
      await apiClient.transformFileToOriginal(data.id, 'project');
      removeFromSource(data);
      toaster.success(`"${truncateTitle(data.title)}" restored to Projects`);
      refreshAfterDrop();
    } catch (err) {
      toaster.push(err.message || 'Failed to restore file');
    }
    return;
  }

  // Projects accepting a project from someday/completed = activate/uncomplete
  if ((data.sourceType === 'someday' || data.sourceType === 'completed') && data.type === 'PROJECT') {
    try {
      if (data.sourceType === 'someday') {
        await apiClient.activateProject(data.id);
      } else {
        await apiClient.uncompleteProject(data.id);
      }
      removeFromSource(data);
      const message = `"${truncateTitle(data.title)}" moved to Projects`;
      // DS11: moves out of Completed are not undoable
      if (data.sourceType === 'someday') recordDrop('move', row, message, 'ACTIVE');
      else toaster.success(message);
      refreshAfterDrop();
    } catch (err) {
      toaster.push(err.message || 'Failed to move item');
    }
    return;
  }

  dialogFor = { id: data.id, close: mover.close };
  const outcome = await mover.showOutcome()
  dialogFor = null;
  if (!outcome) return

  const held = heldDrop(data);
  try {
    if (data.sourceType === 'stuff') {
      await apiClient.clarifyToProject(data.id, {
        title: data.title,
        description: data.description || '',
        outcome
      });
    } else if (data.sourceType === 'action') {
      await dropOp(held, 'leave', () => apiClient.transformActionToProject(data.id, outcome));
    } else if (data.sourceType === 'someday' && data.type === 'ACTION') {
      await apiClient.transformActionToProject(data.id, outcome);
    } else if (data.sourceType === 'completed' && data.type === 'ACTION') {
      await apiClient.uncompleteAction(data.id);
      await apiClient.transformActionToProject(data.id, outcome);
    } else {
      return;
    }
    removeFromSource(data);
    if (held) await held.model.settleHeld(data.id);
    toaster.success(`"${truncateTitle(data.title)}" converted to project`);
    refreshAfterDrop(held?.model);
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToSomeday(data) {
  const row = rowOf(data);
  if ((data.sourceType === 'action' && data.project_shared)
    || (data.sourceType === 'completed' && data.type === 'ACTION' && data.shared)) {
    toaster.push("Shared-project actions can't go to Someday/Maybe. Keep it in the project backlog instead.");
    return;
  }
  if ((data.sourceType === 'project' || (data.sourceType === 'completed' && data.type === 'PROJECT')) && data.shared) {
    toaster.push("Shared projects can't go to Someday/Maybe.");
    return;
  }
  const held = heldDrop(data);
  try {
    if (data.sourceType === 'stuff') {
      await apiClient.clarifyToSomeday(data.id);
    } else if (data.sourceType === 'action') {
      if (data.state === 'SOMEDAY') return;
      await dropOp(held, 'leave', () => apiClient.somedayAction(data.id));
    } else if (data.sourceType === 'project') {
      await apiClient.somedayProject(data.id);
    } else if (data.sourceType === 'completed') {
      if (data.type === 'STUFF') {
        await apiClient.uncompleteStuff(data.id);
        await apiClient.clarifyToSomeday(data.id);
      } else if (data.type === 'ACTION') {
        await apiClient.uncompleteAction(data.id);
        await apiClient.somedayAction(data.id);
      } else if (data.type === 'PROJECT') {
        await apiClient.uncompleteProject(data.id);
        await apiClient.somedayProject(data.id);
      } else return;
    } else {
      return;
    }
    removeFromSource(data);
    if (held) await held.model.settleHeld(data.id);
    const title = truncateTitle(data.title);
    const message = data.sourceType === 'project' && row.next_action_id
      ? `"${title}" moved to Someday. Active actions shelved.`
      : `"${title}" moved to Someday`;
    if (data.sourceType === 'completed') toaster.success(message);
    else recordDrop('move', row, message, 'SOMEDAY');
    refreshAfterDrop(held?.model);
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToToday(data) {
  const row = rowOf(data);
  let undoable = false;
  try {
    if (data.sourceType === 'stuff') {
      const result = await apiClient.clarifyToAction(data.id, {
        title: data.title,
        description: data.description || ''
      });
      await apiClient.todayAction(result.id);
    } else if (data.sourceType === 'action') {
      if (data.state === 'TODAY') return;
      await apiClient.todayAction(data.id);
      undoable = true;
    } else if (data.sourceType === 'project') {
      const result = await confirmAndTransformProjectToAction(data.id);
      if (!result) return;
      await apiClient.todayAction(result.id);
    } else if (data.sourceType === 'someday') {
      if (data.type === 'STUFF') {
        await apiClient.clarifyToAction(data.id, { title: data.title, description: data.description || '' });
        await apiClient.todayAction(result.id);
      } else if (data.type === 'ACTION') {
        await apiClient.activateAction(data.id);
        await apiClient.todayAction(data.id);
        undoable = true;
      } else if (data.type === 'PROJECT') {
        const result = await confirmAndTransformProjectToAction(data.id);
        if (!result) return;
        await apiClient.todayAction(result.id);
      } else return;
    } else if (data.sourceType === 'completed') {
      if (data.type === 'STUFF') {
        await apiClient.clarifyToAction(data.id, { title: data.title, description: data.description || '' });
        await apiClient.todayAction(result.id);
      } else if (data.type === 'ACTION') {
        await apiClient.uncompleteAction(data.id);
        await apiClient.todayAction(data.id);
      } else if (data.type === 'PROJECT') {
        const result = await confirmAndTransformProjectToAction(data.id);
        if (!result) return;
        await apiClient.todayAction(result.id);
      } else return;
    } else {
      return;
    }
    removeFromSource(data);
    const message = `"${truncateTitle(data.title)}" moved to Today`;
    if (undoable) recordDrop('move', row, message, 'TODAY');
    else toaster.success(message);
    refreshAfterDrop();
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToCalendar(data) {
  if (data.sourceType === 'action' && data.state === 'CALENDAR') return;
  const row = rowOf(data);
  let undoable = false;

  // Confirm project-to-action conversion before asking for schedule details
  const isProjectConvert = data.sourceType === 'project'
    || (data.sourceType === 'someday' && data.type === 'PROJECT')
    || (data.sourceType === 'completed' && data.type === 'PROJECT');
  if (isProjectConvert) {
    dialogFor = { id: data.id, close: confirm.close };
    const confirmed = await confirm.show({
      title: 'Convert to Action',
      message: 'Converting this project to an action will trash its backlog actions. Continue?',
      confirmText: 'Convert',
      cancelText: 'Cancel'
    });
    dialogFor = null;
    if (!confirmed) return;
  }

  dialogFor = { id: data.id, close: mover.close };
  const scheduleData = await mover.showSchedule({
    date: '',
    time: '',
    duration: null
  });
  dialogFor = null;

  if (!scheduleData || !scheduleData.date) return;

  try {
    if (data.sourceType === 'stuff') {
      await apiClient.clarifyToAction(data.id, {
        title: data.title,
        description: data.description || '',
        deferType: 'scheduled',
        deferDate: scheduleData.date,
        deferTime: scheduleData.time || null,
        deferDuration: scheduleData.duration || null,
        reminders: scheduleData.reminders
      });
    } else if (data.sourceType === 'action') {
      await apiClient.deferAction(data.id, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders);
      undoable = true;
    } else if (data.sourceType === 'project') {
      // Confirmation already shown above
      const result = await apiClient.transformProjectToAction(data.id);
      await apiClient.deferAction(result.id, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders);
    } else if (data.sourceType === 'someday') {
      if (data.type === 'STUFF') {
        await apiClient.clarifyToAction(data.id, {
          title: data.title, description: data.description || '',
          deferType: 'scheduled', deferDate: scheduleData.date,
          deferTime: scheduleData.time || null, deferDuration: scheduleData.duration || null, reminders: scheduleData.reminders
        });
      } else if (data.type === 'ACTION') {
        await apiClient.activateAction(data.id);
        await apiClient.deferAction(data.id, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders);
        undoable = true;
      } else if (data.type === 'PROJECT') {
        // Confirmation already shown above
        const result = await apiClient.transformProjectToAction(data.id);
        await apiClient.deferAction(result.id, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders);
      } else return;
    } else if (data.sourceType === 'completed') {
      if (data.type === 'STUFF') {
        await apiClient.clarifyToAction(data.id, {
          title: data.title, description: data.description || '',
          deferType: 'scheduled', deferDate: scheduleData.date,
          deferTime: scheduleData.time || null, deferDuration: scheduleData.duration || null, reminders: scheduleData.reminders
        });
      } else if (data.type === 'ACTION') {
        await apiClient.uncompleteAction(data.id);
        await apiClient.deferAction(data.id, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders);
      } else if (data.type === 'PROJECT') {
        // Confirmation already shown above
        const result = await apiClient.transformProjectToAction(data.id);
        await apiClient.deferAction(result.id, 'scheduled', scheduleData.date, scheduleData.time, scheduleData.duration, scheduleData.reminders);
      } else return;
    } else {
      return;
    }
    removeFromSource(data);
    const message = `"${truncateTitle(data.title)}" moved to Calendar`;
    if (undoable) recordDrop('move', row, message, 'CALENDAR');
    else toaster.success(message);
    refreshAfterDrop();
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToWaitingFor(data) {
  if (data.sourceType === 'action' && data.state === 'WAITING') return;
  const row = rowOf(data);
  let undoable = false;

  // Confirm project-to-action conversion before asking for waiting details
  const isProjectConvert = data.sourceType === 'project'
    || (data.sourceType === 'someday' && data.type === 'PROJECT')
    || (data.sourceType === 'completed' && data.type === 'PROJECT');
  if (isProjectConvert) {
    dialogFor = { id: data.id, close: confirm.close };
    const confirmed = await confirm.show({
      title: 'Convert to Action',
      message: 'Converting this project to an action will trash its backlog actions. Continue?',
      confirmText: 'Convert',
      cancelText: 'Cancel'
    });
    dialogFor = null;
    if (!confirmed) return;
  }

  dialogFor = { id: data.id, close: mover.close };
  const pick = await mover.showWaiting({
    waitingFor: ''
  });
  dialogFor = null;

  if (!pick) return;

  const applyWait = async (actionId) => {
    if (pick.kind === 'connection') {
      await apiClient.delegateAction(actionId, pick.userId, pick.email);
    } else {
      await apiClient.waitAction(actionId, pick.value);
    }
  };

  try {
    if (data.sourceType === 'stuff') {
      const result = await apiClient.clarifyToAction(data.id, {
        title: data.title,
        description: data.description || ''
      });
      await applyWait(result.id);
    } else if (data.sourceType === 'action') {
      await applyWait(data.id);
      undoable = true;
    } else if (data.sourceType === 'project') {
      // Confirmation already shown above
      const result = await apiClient.transformProjectToAction(data.id);
      await applyWait(result.id);
    } else if (data.sourceType === 'someday') {
      if (data.type === 'STUFF') {
        const result = await apiClient.clarifyToAction(data.id, { title: data.title, description: data.description || '' });
        await applyWait(result.id);
      } else if (data.type === 'ACTION') {
        await apiClient.activateAction(data.id);
        await applyWait(data.id);
        undoable = true;
      } else if (data.type === 'PROJECT') {
        // Confirmation already shown above
        const result = await apiClient.transformProjectToAction(data.id);
        await applyWait(result.id);
      } else return;
    } else if (data.sourceType === 'completed') {
      if (data.type === 'STUFF') {
        const result = await apiClient.clarifyToAction(data.id, { title: data.title, description: data.description || '' });
        await applyWait(result.id);
      } else if (data.type === 'ACTION') {
        await apiClient.uncompleteAction(data.id);
        await applyWait(data.id);
      } else if (data.type === 'PROJECT') {
        // Confirmation already shown above
        const result = await apiClient.transformProjectToAction(data.id);
        await applyWait(result.id);
      } else return;
    } else {
      return;
    }
    removeFromSource(data);
    const message = `"${truncateTitle(data.title)}" moved to Waiting For`;
    // DS12: delegating to a connection is not undoable
    if (undoable && pick.kind !== 'connection') recordDrop('move', row, message, 'WAITING');
    else toaster.success(message);
    refreshAfterDrop();
  } catch (err) {
    if (!isNotConnection(err)) {
      toaster.push(err.message || 'Failed to move item');
      return;
    }
    const who = recipientLabel(err, pick.email);
    refreshConnections();
    if (data.sourceType === 'action') {
      toaster.push(notConnectionCopy.pickAgain(who));
      return;
    }
    // The first step (clarify / transform / activate / uncomplete) stays; only the delegation was refused
    const madeActive = ['someday', 'completed'].includes(data.sourceType) && data.type === 'ACTION';
    removeFromSource(data);
    toaster.push(madeActive ? notConnectionCopy.activeAgain(who) : notConnectionCopy.inNext(who));
    refreshAfterDrop();
  }
}

async function onDropToReference(data) {
  if (data.sourceType === 'project') {
    dialogFor = { id: data.id, close: confirm.close };
    const confirmed = await confirm.show({
      title: 'Convert to Reference',
      message: 'This will convert the project and all its actions to a reference file. Continue?',
      confirmText: 'Convert',
      cancelText: 'Cancel'
    });
    dialogFor = null;
    if (!confirmed) return;
  }

  const held = heldDrop(data);
  try {
    if (data.sourceType === 'stuff') {
      await apiClient.transformStuffToFile(data.id);
    } else if (data.sourceType === 'action') {
      await dropOp(held, 'leave', () => apiClient.transformActionToFile(data.id));
    } else if (data.sourceType === 'project') {
      await apiClient.transformProjectToFile(data.id);
    } else {
      return;
    }
    removeFromSource(data);
    if (held) await held.model.settleHeld(data.id);
    toaster.success(`"${truncateTitle(data.title)}" moved to Reference`);
    refreshAfterDrop(held?.model);
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

async function onDropToCompleted(data) {
  const row = rowOf(data);
  const held = heldDrop(data);
  try {
    if (data.sourceType === 'stuff') {
      await apiClient.completeStuff(data.id);
    } else if (data.sourceType === 'action') {
      await dropOp(held, 'complete', () => apiClient.completeAction(data.id));
    } else if (data.sourceType === 'project') {
      await apiClient.completeProject(data.id);
    } else if (data.sourceType === 'someday') {
      if (data.type === 'STUFF') {
        await apiClient.completeStuff(data.id);
      } else if (data.type === 'ACTION') {
        await apiClient.completeAction(data.id);
      } else if (data.type === 'PROJECT') {
        await apiClient.completeProject(data.id);
      } else return;
    } else {
      return;
    }
    removeFromSource(data);
    if (held) await held.model.settleHeld(data.id);
    recordDrop('complete', row, `"${truncateTitle(data.title)}" completed`);
    refreshAfterDrop(held?.model);
  } catch (err) {
    toaster.push(err.message || 'Failed to complete item');
  }
}

async function onDropToTrash(data) {
  const row = rowOf(data);
  const held = heldDrop(data);
  let result = null;
  try {
    if (data.sourceType === 'stuff') {
      await apiClient.trashStuff(data.id);
    } else if (data.sourceType === 'action') {
      await dropOp(held, 'leave', () => apiClient.trashAction(data.id));
    } else if (data.sourceType === 'project') {
      result = await apiClient.trashProject(data.id);
    } else if (data.sourceType === 'someday' || data.sourceType === 'completed') {
      if (data.type === 'STUFF') {
        await apiClient.trashStuff(data.id);
      } else if (data.type === 'ACTION') {
        await apiClient.trashAction(data.id);
      } else if (data.type === 'PROJECT') {
        result = await apiClient.trashProject(data.id);
      } else return;
    } else {
      return;
    }
    removeFromSource(data);
    if (held) await held.model.settleHeld(data.id);
    const title = truncateTitle(data.title);
    const message = result?.trashed_actions > 0 ? `"${title}" and its actions moved to trash` : `"${title}" moved to trash`;
    recordDrop('trash', row, message);
    refreshAfterDrop(held?.model);
  } catch (err) {
    toaster.push(err.message || 'Failed to move item');
  }
}

function removeFromInbox(id) {
  const idx = stuffItems.value.findIndex(i => i.id === id);
  if (idx !== -1) {
    stuffItems.value.splice(idx, 1);
  }
}

function removeFromActions(id) {
  // Remove from all action lists (Next, Today, Waiting, Someday, Calendar)
  for (const list of [actionItems, todayItems, waitingItems, somedayItems, calendarItems]) {
    if (list === actionItems && nextHeld.value.some((h) => h.id === id)) continue;
    if (list === todayItems && todayHeld.value.some((h) => h.id === id)) continue;
    const idx = list.value.findIndex(i => i.id === id);
    if (idx !== -1) list.value.splice(idx, 1);
  }
}

function removeFromProjects(id) {
  const idx = projectItems.value.findIndex(i => i.id === id);
  if (idx !== -1) projectItems.value.splice(idx, 1);
}

function removeFromCompleted(id) {
  const idx = completedItems.value.findIndex(i => i.id === id);
  if (idx !== -1) completedItems.value.splice(idx, 1);
}

function removeFromSource(data) {
  if (data.sourceType === 'stuff') removeFromInbox(data.id);
  else if (data.sourceType === 'action') removeFromActions(data.id);
  else if (data.sourceType === 'project') removeFromProjects(data.id);
  else if (data.sourceType === 'someday') {
    // Someday list has mixed types
    const idx = somedayItems.value.findIndex(i => i.id === data.id);
    if (idx !== -1) somedayItems.value.splice(idx, 1);
  }
  else if (data.sourceType === 'completed') removeFromCompleted(data.id);
}
</script>

<style scoped>
.sidebar {
  width: 260px;
  background: var(--color-sidebar-background);
  border-right: 1px solid var(--color-border-light);
  display: flex;
  flex-direction: column;
  padding: 12px 0;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  touch-action: pan-y;
}

.sidebar-section-label {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-tertiary);
  padding: 16px 20px 4px;
}

.sidebar-section-label:first-child {
  padding-top: 4px;
}

.sidebar-footer {
  margin-top: auto;
  border-top: 1px solid var(--color-border-light);
  padding: 8px 0;
  display: flex;
  flex-direction: column;
}

.sidebar-user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  width: 100%;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  position: relative;
  transition: all 0.2s ease;
}

.sidebar-user:hover {
  background: var(--color-bg-hover);
}

.sidebar-user--active,
.sidebar-user--active:hover {
  background: var(--color-bg-accent-light);
}

.sidebar-user--active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--color-action);
}

.sidebar-user__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.sidebar-user__gear {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--color-text-tertiary);
}

.sidebar-user--active .sidebar-user__gear {
  color: var(--color-action);
}

.sidebar-user__name {
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-user__email {
  color: var(--color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
