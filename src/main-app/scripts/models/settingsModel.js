import { reactive, watch } from 'vue'
import { getSettings, updateSettings, liveTz } from '../core/apiClient.js'
import { authModel } from '../core/authModel.js'

// Default settings matching backend defaults
const DEFAULTS = {
    application: {
        new_items_position: 'end',
        timezone: 'UTC',
    },
    calendar: {
        time_format: '24-hour',
        business_hours_start: '09:00',
        business_hours_end: '17:00',
        business_days: ['mon', 'tue', 'wed', 'thu', 'fri'],
        week_start: 'mon',
        reminder_timed: null,
        reminder_all_day: null,
    },
    tags: {
        presets: [],
    },
    review: {
        enabled: true,
        template_id: null,
        last_review_date: null,
        dismissed_tips: [],
        in_progress: null,
    },
    horizons: {
        enabled: true,
    },
}

const DAY_NAME_TO_NUM = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }
const DAY_NUM_TO_NAME = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

let instance = null

export function settingsModel() {
    if (instance) return instance

    const state = reactive({
        // Application settings
        newItemsPosition: 'end',
        timezone: liveTz(), // displayed default seeded from the browser; becomes a stored override only when the user picks one

        // Calendar settings
        timeFormat: '24-hour',
        businessHoursStart: 9,
        businessHoursEnd: 17,
        businessDays: [1, 2, 3, 4, 5], // 0=Sun, 1=Mon, ...
        weekStart: 'mon',
        // Default reminders (null = none): {minutes_before, channel} / {days_before, at, channel}
        reminderTimed: null,
        reminderAllDay: null,

        // Tag settings
        tagPresets: [],

        // Review settings
        reviewEnabled: true,
        reviewTemplateId: null,
        reviewLastDate: null,
        reviewInProgress: null,
        dismissedTips: [],

        // Horizons of Focus
        horizonsEnabled: true,

        // Onboarding — unknown counts as seen
        onboardingCompleted: true,

        // Loading state
        loading: false,
        loaded: false,
        error: null,

        // Saving state per setting (for showing spinners)
        saving: {
            newItemsPosition: false,
            timezone: false,
            timeFormat: false,
            businessHoursStart: false,
            businessHoursEnd: false,
            businessDays: false,
            weekStart: false,
            reminderTimed: false,
            reminderAllDay: false,
            tagPresets: false,
            reviewEnabled: false,
            reviewTemplateId: false,
            reviewLastDate: false,
            reviewInProgress: false,
            dismissedTips: false,
            horizonsEnabled: false,
        },
    })

    function parseHour(timeStr) {
        if (!timeStr) return 9
        const [hours] = timeStr.split(':')
        return parseInt(hours, 10)
    }

    function formatHour(hour) {
        return `${String(hour).padStart(2, '0')}:00`
    }

    function dayNamesToNumbers(names) {
        if (!Array.isArray(names)) return [1, 2, 3, 4, 5]
        return names.map(name => DAY_NAME_TO_NUM[name]).filter(n => n !== undefined).sort((a, b) => a - b)
    }

    function dayNumbersToNames(numbers) {
        if (!Array.isArray(numbers)) return ['mon', 'tue', 'wed', 'thu', 'fri']
        return numbers.map(n => DAY_NUM_TO_NAME[n]).filter(Boolean)
    }

    function applySettings(settings) {
        if (settings.application) {
            state.newItemsPosition = settings.application.new_items_position || DEFAULTS.application.new_items_position
            // Stored override wins; with no override, show the live browser tz for display only (server-side auto-capture owns the real default)
            state.timezone = settings.application.timezone || liveTz()
        }
        if (settings.calendar) {
            state.timeFormat = settings.calendar.time_format || DEFAULTS.calendar.time_format
            state.businessHoursStart = parseHour(settings.calendar.business_hours_start)
            state.businessHoursEnd = parseHour(settings.calendar.business_hours_end)
            state.businessDays = dayNamesToNumbers(settings.calendar.business_days)
            state.weekStart = settings.calendar.week_start || DEFAULTS.calendar.week_start
            state.reminderTimed = settings.calendar.reminder_timed ?? DEFAULTS.calendar.reminder_timed
            state.reminderAllDay = settings.calendar.reminder_all_day ?? DEFAULTS.calendar.reminder_all_day
        }
        if (settings.tags) {
            state.tagPresets = Array.isArray(settings.tags.presets) ? settings.tags.presets : []
        }
        if (settings.review) {
            state.reviewEnabled = settings.review.enabled ?? DEFAULTS.review.enabled
            state.reviewTemplateId = settings.review.template_id ?? DEFAULTS.review.template_id
            state.reviewLastDate = settings.review.last_review_date ?? DEFAULTS.review.last_review_date
            state.reviewInProgress = settings.review.in_progress ?? DEFAULTS.review.in_progress
            state.dismissedTips = Array.isArray(settings.review.dismissed_tips) ? settings.review.dismissed_tips : []
        }
        if (settings.horizons) {
            state.horizonsEnabled = settings.horizons.enabled ?? DEFAULTS.horizons.enabled
        }
        state.onboardingCompleted = settings.onboarding?.completed !== false
    }

    // Load settings from localStorage as fallback
    function loadFromLocalStorage() {
        state.newItemsPosition = localStorage.getItem('pref-add-position') || 'end'

        const timeFormat = localStorage.getItem('calendar_time_format')
        state.timeFormat = timeFormat === '12h' ? '12-hour' : (timeFormat === '24h' ? '24-hour' : '24-hour')

        state.businessHoursStart = parseInt(localStorage.getItem('calendar_business_hours_start')) || 9
        state.businessHoursEnd = parseInt(localStorage.getItem('calendar_business_hours_end')) || 17
        state.businessDays = JSON.parse(localStorage.getItem('calendar_business_days') || '[1,2,3,4,5]')
        state.tagPresets = JSON.parse(localStorage.getItem('tag_presets') || '[]')
    }

    // Save settings to localStorage for quick access
    function saveToLocalStorage() {
        localStorage.setItem('pref-add-position', state.newItemsPosition)

        // Convert API format to old localStorage format for backwards compatibility
        const timeFormatOld = state.timeFormat === '12-hour' ? '12h' : '24h'
        localStorage.setItem('calendar_time_format', timeFormatOld)

        localStorage.setItem('calendar_business_hours_start', state.businessHoursStart.toString())
        localStorage.setItem('calendar_business_hours_end', state.businessHoursEnd.toString())
        localStorage.setItem('calendar_business_days', JSON.stringify(state.businessDays))

        localStorage.setItem('tag_presets', JSON.stringify(state.tagPresets))
    }

    async function load() {
        if (state.loading) return

        state.loading = true
        state.error = null

        try {
            const settings = await getSettings()
            applySettings(settings)
            saveToLocalStorage()
            state.loaded = true
        } catch (err) {
            state.error = err
            loadFromLocalStorage()
        } finally {
            state.loading = false
        }
    }

    async function save(section, data) {
        try {
            await updateSettings({ [section]: data })
            saveToLocalStorage()
        } catch (err) {
            state.error = err
            throw err
        }
    }

    // Update application settings
    async function setNewItemsPosition(value) {
        const oldValue = state.newItemsPosition
        state.newItemsPosition = value
        state.saving.newItemsPosition = true
        saveToLocalStorage()
        try {
            await save('application', { new_items_position: value })
        } catch (err) {
            state.newItemsPosition = oldValue
            saveToLocalStorage()
            throw err
        } finally {
            state.saving.newItemsPosition = false
        }
    }

    async function setTimezone(value) {
        const oldValue = state.timezone
        state.timezone = value
        state.saving.timezone = true
        try {
            await save('application', { timezone: value })
        } catch (err) {
            state.timezone = oldValue
            throw err
        } finally {
            state.saving.timezone = false
        }
    }

    // Update calendar settings
    async function setTimeFormat(value) {
        const oldValue = state.timeFormat
        state.timeFormat = value
        state.saving.timeFormat = true
        saveToLocalStorage()
        try {
            await save('calendar', { time_format: value })
        } catch (err) {
            state.timeFormat = oldValue
            saveToLocalStorage()
            throw err
        } finally {
            state.saving.timeFormat = false
        }
    }

    async function setBusinessHoursStart(value) {
        const oldValue = state.businessHoursStart
        state.businessHoursStart = value
        state.saving.businessHoursStart = true
        saveToLocalStorage()
        try {
            await save('calendar', { business_hours_start: formatHour(value) })
        } catch (err) {
            state.businessHoursStart = oldValue
            saveToLocalStorage()
            throw err
        } finally {
            state.saving.businessHoursStart = false
        }
    }

    async function setBusinessHoursEnd(value) {
        const oldValue = state.businessHoursEnd
        state.businessHoursEnd = value
        state.saving.businessHoursEnd = true
        saveToLocalStorage()
        try {
            await save('calendar', { business_hours_end: formatHour(value) })
        } catch (err) {
            state.businessHoursEnd = oldValue
            saveToLocalStorage()
            throw err
        } finally {
            state.saving.businessHoursEnd = false
        }
    }

    async function setBusinessDays(value) {
        const oldValue = [...state.businessDays]
        state.businessDays = value
        state.saving.businessDays = true
        saveToLocalStorage()
        try {
            await save('calendar', { business_days: dayNumbersToNames(value) })
        } catch (err) {
            state.businessDays = oldValue
            saveToLocalStorage()
            throw err
        } finally {
            state.saving.businessDays = false
        }
    }

    async function setWeekStart(value) {
        const oldValue = state.weekStart
        state.weekStart = value
        state.saving.weekStart = true
        try {
            await save('calendar', { week_start: value })
        } catch (err) {
            state.weekStart = oldValue
            throw err
        } finally {
            state.saving.weekStart = false
        }
    }

    // kind: 'timed' | 'allDay'; value null = no default
    async function setReminderDefault(kind, value) {
        const key = kind === 'allDay' ? 'reminderAllDay' : 'reminderTimed'
        const oldValue = state[key]
        state[key] = value
        state.saving[key] = true
        try {
            await save('calendar', { [kind === 'allDay' ? 'reminder_all_day' : 'reminder_timed']: value })
        } catch (err) {
            state[key] = oldValue
            throw err
        } finally {
            state.saving[key] = false
        }
    }

    // Default reminders in the editor's shape
    function getReminderDefaults() {
        return { timed: state.reminderTimed, allDay: state.reminderAllDay }
    }

    // Update tag settings
    async function setTagPresets(value) {
        const oldValue = [...state.tagPresets]
        state.tagPresets = value
        state.saving.tagPresets = true
        saveToLocalStorage()
        try {
            await save('tags', { presets: value })
        } catch (err) {
            state.tagPresets = oldValue
            saveToLocalStorage()
            throw err
        } finally {
            state.saving.tagPresets = false
        }
    }

    // Update review settings
    async function setReviewEnabled(value) {
        const oldValue = state.reviewEnabled
        state.reviewEnabled = value
        state.saving.reviewEnabled = true
        try {
            await save('review', { enabled: value })
        } catch (err) {
            state.reviewEnabled = oldValue
            throw err
        } finally {
            state.saving.reviewEnabled = false
        }
    }

    async function setHorizonsEnabled(value) {
        const oldValue = state.horizonsEnabled
        state.horizonsEnabled = value
        state.saving.horizonsEnabled = true
        try {
            await save('horizons', { enabled: value })
        } catch (err) {
            state.horizonsEnabled = oldValue
            throw err
        } finally {
            state.saving.horizonsEnabled = false
        }
    }

    async function setReviewTemplateId(id) {
        const oldValue = state.reviewTemplateId
        state.reviewTemplateId = id
        state.saving.reviewTemplateId = true
        try {
            await save('review', { template_id: id })
        } catch (err) {
            state.reviewTemplateId = oldValue
            throw err
        } finally {
            state.saving.reviewTemplateId = false
        }
    }

    async function setReviewInProgress(value) {
        state.saving.reviewInProgress = true
        try {
            await save('review', { in_progress: value })
            state.reviewInProgress = value
        } finally {
            state.saving.reviewInProgress = false
        }
    }

    async function completeReview(date) {
        state.saving.reviewLastDate = true
        try {
            await save('review', { last_review_date: date, in_progress: null })
            state.reviewLastDate = date
            state.reviewInProgress = null
        } finally {
            state.saving.reviewLastDate = false
        }
    }

    async function dismissTip(key) {
        if (state.dismissedTips.includes(key)) return
        const oldValue = [...state.dismissedTips]
        state.dismissedTips = [...state.dismissedTips, key]
        state.saving.dismissedTips = true
        try {
            await save('review', { dismissed_tips: state.dismissedTips })
        } catch (err) {
            state.dismissedTips = oldValue
            throw err
        } finally {
            state.saving.dismissedTips = false
        }
    }

    // Set locally first and kept on failure, so the tour doesn't reopen this session; the server copy retries next load
    async function completeOnboarding() {
        state.onboardingCompleted = true
        await save('onboarding', { completed: true })
    }

    function isTipDismissed(key) {
        return state.dismissedTips.includes(key)
    }

    // Get calendar settings object (for calendarModel compatibility)
    function getCalendarSettings() {
        return {
            timeFormat: state.timeFormat === '12-hour' ? '12h' : '24h',
            businessHoursStart: state.businessHoursStart,
            businessHoursEnd: state.businessHoursEnd,
            businessDays: state.businessDays,
            weekStartsOn: DAY_NAME_TO_NUM[state.weekStart] ?? 1,
        }
    }

    // Initialize from localStorage immediately (for components that mount before API load completes)
    loadFromLocalStorage()

    // Another user may sign in in this tab — drop the previous user's server settings so the next dashboard mount reloads them
    watch(authModel().isAuthenticated, () => {
        state.loaded = false
        state.onboardingCompleted = true
    })

    instance = {
        state,
        load,
        save,
        setNewItemsPosition,
        setTimezone,
        setTimeFormat,
        setBusinessHoursStart,
        setBusinessHoursEnd,
        setBusinessDays,
        setWeekStart,
        setReminderDefault,
        getReminderDefaults,
        setTagPresets,
        setReviewEnabled,
        setHorizonsEnabled,
        setReviewTemplateId,
        setReviewInProgress,
        completeReview,
        dismissTip,
        completeOnboarding,
        isTipDismissed,
        getCalendarSettings,
    }

    return instance
}
