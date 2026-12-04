// Reminders on scheduled actions: labels, draft lines and the shapes sent to the API (numbers come from reminder_limits)

export const CHANNEL_LABELS = { push: 'Notification', email: 'Email' }
const STATUS_LABELS = { sent: 'Sent', passed: 'Passed' }

export function leadLabel(lead, allDay) {
    if (allDay) {
        if (lead === 0) return 'On the day'
        if (lead === 1) return 'The day before'
        if (lead === 7) return '1 week before'
        return `${lead} days before`
    }
    if (lead === 0) return 'At start time'
    if (lead === 10080) return '1 week before'
    if (lead % 1440 === 0) return lead === 1440 ? '1 day before' : `${lead / 1440} days before`
    if (lead % 60 === 0) return lead === 60 ? '1 hour before' : `${lead / 60} hours before`
    return `${lead} minutes before`
}

export function clockLabel(time, is12h) {
    if (!time) return ''
    const [h, m] = time.split(':')
    const hour = parseInt(h)
    if (is12h) return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`
    return `${String(hour).padStart(2, '0')}:${m}`
}

export function leadOf(reminder) {
    return reminder.minutes_before ?? reminder.days_before
}

// "30 minutes before · Notification", "The day before at 09:00 · Email"
export function reminderSummary(reminder, is12h) {
    const allDay = reminder.days_before != null
    let text = leadLabel(leadOf(reminder), allDay)
    if (allDay) text += ` at ${clockLabel(reminder.at, is12h)}`
    return `${text} · ${CHANNEL_LABELS[reminder.channel] || reminder.channel}`
}

export function reminderStatusLabel(reminder) {
    return STATUS_LABELS[reminder.status] || ''
}

export function makeReminder(lead, allDay, channel, at) {
    return allDay ? { channel, days_before: lead, at } : { channel, minutes_before: lead }
}

// A new line: the kind's Settings default, else the new-line lead; Notification only when a device shows them
export function newReminder(allDay, defaults, limits, hasPushDevice) {
    const fallbackChannel = hasPushDevice ? 'push' : 'email'
    const def = allDay ? defaults?.allDay : defaults?.timed
    if (def) return makeReminder(leadOf(def), allDay, def.channel || fallbackChannel, def.at || limits?.all_day_at)
    const lead = allDay ? limits?.new_line_days_before : limits?.new_line_minutes_before
    return makeReminder(lead ?? 0, allDay, fallbackChannel, limits?.all_day_at)
}

// The kind's default as editor lines (none = no lines)
export function defaultReminders(allDay, defaults) {
    const def = allDay ? defaults?.allDay : defaults?.timed
    return def ? [makeReminder(leadOf(def), allDay, def.channel, def.at)] : []
}

function nearest(value, offered) {
    if (!offered?.length) return value
    return offered.reduce((best, o) => {
        const d = Math.abs(o - value), bd = Math.abs(best - value)
        return d < bd || (d === bd && o > best) ? o : best
    }, offered[0])
}

// The kind-change rule on an unsaved draft (the server applies the same rule to saved lists)
export function convertReminders(list, toAllDay, limits) {
    return list.map(r => {
        if (toAllDay && r.minutes_before != null) {
            const days = nearest(Math.floor(r.minutes_before / 1440), limits?.all_day_days_before)
            return makeReminder(days, true, r.channel, limits?.all_day_at)
        }
        if (!toAllDay && r.days_before != null) {
            const minutes = r.days_before === 0 ? limits?.new_line_minutes_before : r.days_before * 1440
            return makeReminder(nearest(minutes, limits?.timed_minutes_before), false, r.channel)
        }
        return r
    })
}

function reminderKey(r) {
    return `${r.channel}|${r.minutes_before ?? ''}|${r.days_before ?? ''}|${r.at ?? ''}`
}

// The write shape: no status, equal reminders merged (first kept)
export function toWriteReminders(list) {
    const seen = new Set()
    const out = []
    for (const r of list) {
        const key = reminderKey(r)
        if (seen.has(key)) continue
        seen.add(key)
        out.push(r.days_before != null
            ? { channel: r.channel, days_before: r.days_before, at: r.at }
            : { channel: r.channel, minutes_before: r.minutes_before })
    }
    return out
}

// Browser-local moment of a reminder (the app's wall-clock convention, as for overdue)
export function reminderMoment(reminder, date, time) {
    if (!date) return null
    if (reminder.days_before != null) {
        const d = new Date(`${date}T${reminder.at || '00:00'}`)
        d.setDate(d.getDate() - reminder.days_before)
        return d
    }
    if (!time) return null
    const d = new Date(`${date}T${time}`)
    d.setMinutes(d.getMinutes() - reminder.minutes_before)
    return d
}
