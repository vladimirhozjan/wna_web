import { ref, watch } from 'vue'
import { authModel } from './authModel.js'
import { settingsModel } from '../models/settingsModel.js'
import { convertReminders, defaultReminders, toWriteReminders } from './reminders.js'

// Reminders while scheduling (Clarify, Schedule dialog): prefilled with the kind's default; untouched sends nothing so the
// server applies the default, touched sends the list. allDay() = the schedule has no time.
export function useReminderDraft(allDay) {
    const settings = settingsModel()
    const auth = authModel()
    const lines = ref([])
    const touched = ref(false)

    function reset() {
        touched.value = false
        lines.value = defaultReminders(allDay(), settings.getReminderDefaults())
    }

    function edit(list) {
        touched.value = true
        lines.value = list
    }

    function submitValue() {
        return touched.value ? toWriteReminders(lines.value) : undefined
    }

    watch(allDay, (isAllDay) => {
        if (!touched.value) return reset()
        lines.value = convertReminders(lines.value, isAllDay, auth.currentUser.value?.reminder_limits)
    })

    watch(() => [settings.state.reminderTimed, settings.state.reminderAllDay], () => {
        if (!touched.value) reset()
    })

    reset()

    return { lines, reset, edit, submitValue }
}
