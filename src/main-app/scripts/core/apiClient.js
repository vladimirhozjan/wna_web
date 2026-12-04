import {httpApi} from './httpApi.js'
import {upgradeModel} from './upgradeModel.js'
import {flagsModel} from './flagsModel.js'
import {authModel} from './authModel.js'
import {PAGE_SIZE, getDomains} from './domains.js'
import {referenceModel} from '../models/referenceModel.js'

function friendlyUpgradeMessage(raw, {storageHint = null} = {}) {
    if (!raw) return 'You\'ve reached a limit on your current plan. Upgrade to unlock more and keep your system growing.'
    const lower = raw.toLowerCase()
    // Before the project match — the template cap message also contains "project"
    if (lower.includes('template'))
        return 'You\'ve reached the template limit on the Free plan. Upgrade to Pro for unlimited project templates.'
    if (lower.includes('project'))
        return 'You\'ve reached the project limit on your current plan. Upgrade to Pro for unlimited projects and keep organizing your work.'
    if (lower.includes('tag'))
        return 'You\'ve reached the tag limit on your current plan. Upgrade to Pro for unlimited tags and better context filtering.'
    // Before the storage match — the reference gate message also contains "file"
    if (lower.includes('reference')) {
        const msg = 'Full reference file management is available on Pro and Team plans. Upgrade to upload and organize your files.'
        return referenceModel().showSwitch.value ? `${msg} Or use the Google Drive side — files there can be organized on every plan.` : msg
    }
    if (lower.includes('storage') || lower.includes('file')) {
        const msg = authModel().currentUser.value?.subscription_tier === 'team'
            ? 'You\'ve reached your storage limit. Free up space by deleting files you no longer need.'
            : 'You\'ve reached your storage limit. Upgrade your plan for more space to keep your reference files organized.'
        if (storageHint === 'side') return `${msg} Or keep it on the Google Drive side — files there don't count toward your limit.`
        return flagsModel().hasFlag('drive') ? `${msg} Or connect Google Drive in Settings — files saved there don't count toward your limit.` : msg
    }
    if (lower.includes('recurring'))
        return 'Recurring templates let you automate repeating actions. This feature is available on Pro and Team plans.'
    return raw
}

function driveErrorMessage(code, method) {
    switch (code) {
        case 'drive_reconnect_required':
            return method === 'get' ? 'Reconnect Google Drive to open this file' : 'Reconnect Google Drive to make changes'
        case 'drive_disabled':
            return 'Drive storage is temporarily unavailable'
        case 'drive_file_too_large':
            return 'This file is too large to open in WhatsNextAction — open it in Google Drive'
        default:
            return null
    }
}

// Blob responses carry their JSON error body as a Blob
async function parseBlobError(err) {
    const data = err.response?.data
    if (data instanceof Blob) {
        try {
            err.response.data = JSON.parse(await data.text())
        } catch {
            err.response.data = {}
        }
    }
    return err
}

function normalizeError(error, {storageHint = null, quiet = false, picture = false} = {}) {
    if (error.response) {
        const cfg = error.config || {}
        console.error(`[api] ${cfg.method?.toUpperCase() || 'REQ'} ${cfg.url || ''} → ${error.response.status}`)
    } else if (error.request) {
        console.error('[api] no response', error.config?.url || '', error.message)
    } else {
        console.error('[api] error', error.message || error)
    }
    // Axios response error
    if (error.response) {
        const status = error.response.status
        const data = error.response.data || {}
        const backendMsg = data.message || data.detail || data.error

        // A broken grant is only seen on use — any Google-side 409 switches the Reference Google side to the reconnect bar
        if (data.error === 'drive_reconnect_required') {
            referenceModel().markGrantBroken()
        }

        const driveMsg = driveErrorMessage(data.error, error.config?.method)
        if (driveMsg) return {status, code: data.error, message: driveMsg}

        // Tier limit errors (403 with upgrade_message or limit field)
        if (status === 403 && (data.upgrade_message || data.limit != null)) {
            if (quiet) return {status, message: backendMsg || 'Limit reached', upgrade: true}
            const upgrade = upgradeModel()
            upgrade.show({
                message: friendlyUpgradeMessage(data.upgrade_message || backendMsg, {storageHint}),
                limit: data.limit,
            })
            return {status, message: backendMsg || 'Limit reached', upgrade: true}
        }

        // Above the user_service body cap the picture 413 has no body — every picture 413 is the same error
        if (status === 413 && picture) return {status, code: 'picture_too_large', message: 'picture_too_large'}

        // File/storage limit errors (413)
        if (status === 413) {
            if (quiet) return {status, message: backendMsg || 'File too large or storage quota exceeded.'}
            const upgrade = upgradeModel()
            upgrade.show({
                message: friendlyUpgradeMessage(data.upgrade_message || backendMsg || 'storage', {storageHint}),
                limit: data.limit,
                kind: 'storage',
            })
            return {status, message: backendMsg || 'File too large or storage quota exceeded.'}
        }

        // Backend message → has priority
        if (backendMsg) {
            const normalized = {status, message: backendMsg, fromServer: true}
            if (data.user_id) normalized.user_id = data.user_id
            if (['drive_file_not_found', 'not_a_connection', 'name_too_long', 'unsupported_image'].includes(data.error)) normalized.code = data.error
            return normalized
        }

        // Fallback messages by status
        switch (status) {
            case 400:
                return {status, message: "Invalid request (400)."}
            case 401:
                return {status, message: "Unauthorized (401). Please log in."}
            case 403:
                return {status, message: "Forbidden (403). You don't have permission."}
            case 404:
                return {status, message: "Resource not found (404)."}
            case 409:
                return {status, message: "Conflict. The request cannot be completed."}
            case 422:
                return {status, message: "Unprocessable entity (422). Invalid input."}
            case 429:
                return {status, message: "Too many requests. Please try again later."}
            case 500:
                return {status, message: "Internal server error. Please try again later."}
            case 503:
                return {status, message: "Service unavailable. Please try again later."}
            default:
                return {status, message: `Server error (${status}).`}
        }
    }

    // Axios request sent but no response (network/server unreachable)
    if (error.request) {
        return {status: null, message: "No response from server. Check your connection."}
    }

    // Anything else (unexpected local error)
    return {status: null, message: error.message || "Unknown error."}
}

// An area / goal deleted meanwhile answers its code; the caller reloads the picker options
function projectLinkError(err) {
    const normalized = {...normalizeError(err), code: err.response?.data?.error}
    if (normalized.code === 'invalid_area_id' || normalized.code === 'invalid_goal_id') {
        normalized.message = "Couldn't save. Try again."
    }
    return normalized
}

function authHeaders() {
    const token = localStorage.getItem('auth_token')
    return {Authorization: `Bearer ${token}`}
}

function addToTop() {
    return localStorage.getItem('pref-add-position') === 'beginning'
}

// Caller's live IANA tz; required on day-scoped endpoints so the backend windows "today" in the user's local zone (DST-aware).
export function liveTz() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

// Fire and forget through fetch: a blocked or failed count must not mark the app offline or reach the user
export function recordVisit(body) {
    fetch(`${httpApi.defaults.baseURL || ''}/v1/visits`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body),
    }).catch(() => {})
}

function signupFields({utm = null, ref = null} = {}) {
    return {...(utm && {signup_utm: utm}), ...(ref && {signup_ref: ref})}
}

export async function registerUser({email, password, signup = {}}) {
    try {
        const res = await httpApi.post('/v1/user/register', {email, password, timezone: liveTz(), ...signupFields(signup)})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function verifyEmail(token) {
    try {
        const res = await httpApi.post('/v1/user/verify-email', {token})
        const data = res.data

        if (data.access_token && data.refresh_token) {
            localStorage.setItem('auth_token', data.access_token)
            localStorage.setItem('refresh_token', data.refresh_token)
            if (data.refresh_token_hash) localStorage.setItem('refresh_token_hash', data.refresh_token_hash)
        }

        return data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function resendVerification(email) {
    try {
        const res = await httpApi.post('/v1/user/resend-verification', {email})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function checkVerificationStatus(userId) {
    try {
        const res = await httpApi.get('/v1/user/verified', { params: { id: userId } })
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getNotificationSettings() {
    try {
        const res = await httpApi.get('/v1/notification/settings', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateNotificationSettings(settings) {
    try {
        const res = await httpApi.put('/v1/notification/settings', settings, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getPushConfig() {
    try {
        const res = await httpApi.get('/v1/notification/push-config', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// sub = PushSubscription.toJSON() of this browser
export async function putPushSubscription(sub) {
    try {
        const body = {platform: 'web', endpoint: sub.endpoint, keys: {p256dh: sub.keys.p256dh, auth: sub.keys.auth}}
        const res = await httpApi.put('/v1/user/push-subscription', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deletePushSubscription() {
    try {
        const res = await httpApi.delete('/v1/user/push-subscription', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// Email to Inbox — Pro/Team only; endpoints return 403 for Free.
export async function getInboxEmail() {
    try {
        const res = await httpApi.get('/v1/email/inbox', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function generateInboxEmail() {
    try {
        const res = await httpApi.post('/v1/email/inbox/generate', {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// UI label is "Reset address"; endpoint name stays `regenerate`.
export async function regenerateInboxEmail() {
    try {
        const res = await httpApi.post('/v1/email/inbox/regenerate', {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function setInboxEmailEnabled(enabled) {
    try {
        const res = await httpApi.put('/v1/email/inbox', {enabled}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function loginUser({email, password}) {
    try {
        const res = await httpApi.post('/v1/user/login', {email, password})
        const data = res.data

        if (!data.access_token || !data.refresh_token) {
            // noinspection ExceptionCaughtLocallyJS
            throw new Error('Unexpected response from server')
        }

        localStorage.setItem('auth_token', data.access_token)
        localStorage.setItem('refresh_token', data.refresh_token)
        if (data.refresh_token_hash) localStorage.setItem('refresh_token_hash', data.refresh_token_hash)

        return data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function refreshToken() {
    try {
        const access = localStorage.getItem('auth_token')
        const refresh = localStorage.getItem('refresh_token')

        if (!refresh) {
            // noinspection ExceptionCaughtLocallyJS
            throw new Error('Refresh token missing.')
        }

        const res = await httpApi.post(
            '/v1/user/refresh',
            {refresh_token: refresh},
            {headers: {Authorization: `Bearer ${access}`}}
        )

        const data = res.data

        if (!data.access_token || !data.refresh_token) {
            // noinspection ExceptionCaughtLocallyJS
            throw new Error('Unexpected response from server')
        }

        localStorage.setItem('auth_token', data.access_token)
        localStorage.setItem('refresh_token', data.refresh_token)
        if (data.refresh_token_hash) localStorage.setItem('refresh_token_hash', data.refresh_token_hash)

        return data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getPublicFlags() {
    try {
        const res = await httpApi.get('/v1/flags/public')
        return res.data
    } catch {
        return { flags: [] }
    }
}

export async function getUser() {
    try {
        const res = await httpApi.get('/v1/user/get', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateUserName(name) {
    try {
        const res = await httpApi.put('/v1/user/name', {name}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// The server reads the image type from the bytes; the file goes as the raw body
export async function uploadUserPicture(file) {
    try {
        const res = await httpApi.put('/v1/user/picture', file, {
            headers: {...authHeaders(), 'Content-Type': file.type || 'application/octet-stream'},
        })
        return res.data
    } catch (err) {
        throw normalizeError(err, {picture: true})
    }
}

export async function removeUserPicture() {
    try {
        const res = await httpApi.delete('/v1/user/picture', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

let apiBase = null

// picture_url is API-relative
export function pictureSrc(path) {
    if (!path) return null
    if (apiBase === null) apiBase = getDomains().base_url
    return `${apiBase}${path}`
}

export async function forgotPassword(email) {
    try {
        const res = await httpApi.post('/v1/user/forgot', {email})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function resetPassword(password, token) {
    try {
        const res = await httpApi.post('/v1/user/reset', {password, token})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteUser() {
    try {
        const res = await httpApi.delete('/v1/user/delete', {headers: authHeaders()})

        return res.data || true // DELETE lahko vrača 204 (no content)
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function changePassword(currentPassword, newPassword) {
    try {
        const refreshTokenHash = localStorage.getItem('refresh_token_hash')
        const res = await httpApi.post('/v1/user/change-password', {
            current_password: currentPassword,
            new_password: newPassword,
            refresh_token_hash: refreshTokenHash
        }, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listSessions() {
    try {
        const refreshTokenHash = localStorage.getItem('refresh_token_hash')
        const res = await httpApi.get('/v1/user/sessions', {
            params: refreshTokenHash ? {refresh_token_hash: refreshTokenHash} : {},
            headers: authHeaders()
        })
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function revokeSession(sessionId) {
    try {
        const res = await httpApi.delete(`/v1/user/sessions/${sessionId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function revokeAllSessions() {
    try {
        const refreshTokenHash = localStorage.getItem('refresh_token_hash')
        const res = await httpApi.delete('/v1/user/sessions', {
            data: {refresh_token_hash: refreshTokenHash},
            headers: authHeaders()
        })
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getOauthRequest(handle) {
    try {
        const res = await httpApi.get(`/v1/user/oauth/requests/${encodeURIComponent(handle)}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function approveOauthRequest(handle) {
    try {
        const res = await httpApi.post(`/v1/user/oauth/requests/${encodeURIComponent(handle)}/approve`, null, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function denyOauthRequest(handle) {
    try {
        const res = await httpApi.post(`/v1/user/oauth/requests/${encodeURIComponent(handle)}/deny`, null, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listAiApps() {
    try {
        const res = await httpApi.get('/v1/user/ai-apps', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function removeAiApp(id) {
    try {
        const res = await httpApi.delete(`/v1/user/ai-apps/${id}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function addStuff({title, description = "", state = "INBOX", client_key = null, input_type = null}, {quiet = false} = {}) {
    try {
        const body = {title, description, state, add_to_top: addToTop()}
        if (client_key) body.client_key = client_key
        if (input_type) body.input_type = input_type
        const res = await httpApi.post('/v1/stuff', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err, {quiet})
    }
}

export async function updateStuff(stuffId, {title, description = ""}) {
    try {
        const res = await httpApi.put(`/v1/stuff/${stuffId}`, {title, description}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getStuff(stuffId) {
    try {
        const res = await httpApi.get(`/v1/stuff/${stuffId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getStuffByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/inbox/pos/${position}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteStuff(stuffId) {
    try {
        const res = await httpApi.delete(`/v1/stuff/${stuffId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function trashStuff(stuffId) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/trash`, {}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveStuff(stuffId, destination) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listStuff({limit = PAGE_SIZE, cursor = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/inbox', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function logoutUser() {
    // Revoke the current session on the server before clearing local state
    const refreshToken = localStorage.getItem('refresh_token')
    if (refreshToken) {
        try {
            await httpApi.post('/v1/user/logout', {refresh_token: refreshToken}, {
                headers: {'Authorization': `Bearer ${refreshToken}`}
            })
        } catch {
            // Server revocation failed — still clear local state
        }
    }

    localStorage.removeItem('auth_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('refresh_token_hash')
    delete httpApi.defaults.headers.Authorization
}

// ── Clarify API ──

export async function clarifyToAction(stuffId, actionData) {
    try {
        const body = {
            target: 'action',
            title: actionData.title,
            add_to_top: addToTop(),
        }
        if (actionData.description) body.description = actionData.description
        if (actionData.tags?.length) body.tags = actionData.tags
        if (actionData.waitingFor) body.waiting_for = actionData.waitingFor

        // Deferred dates
        if (actionData.deferType === 'scheduled' && actionData.deferDate) {
            body.scheduled_date = actionData.deferDate
            if (actionData.deferTime) body.scheduled_time = actionData.deferTime
            if (actionData.deferDuration) body.scheduled_duration = actionData.deferDuration
            // Absent = the server applies the user's default reminder
            if (actionData.reminders !== undefined) body.reminders = actionData.reminders
        } else if (actionData.deferType === 'start' && actionData.deferDate) {
            body.start_date = actionData.deferDate
            if (actionData.deferTime) body.start_time = actionData.deferTime
        }

        // Derive state from data if not explicitly set
        if (actionData.state) {
            body.state = actionData.state
        } else if (body.scheduled_date) {
            body.state = 'calendar'
        } else if (body.waiting_for) {
            body.state = 'waiting'
        }

        // Due date
        if (actionData.dueDate) {
            body.due_date = actionData.dueDate
            if (actionData.dueTime) body.due_time = actionData.dueTime
        }

        const res = await httpApi.post(`/v1/stuff/${stuffId}/transform`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function clarifyToProject(stuffId, projectData) {
    try {
        const body = {
            target: 'project',
            title: projectData.title,
            add_to_top: addToTop(),
        }
        if (projectData.description) body.description = projectData.description
        if (projectData.outcome) body.outcome = projectData.outcome
        if (projectData.tags?.length) body.tags = projectData.tags
        if (projectData.area_id) body.area_id = projectData.area_id
        if (projectData.goal_id) body.goal_id = projectData.goal_id

        const res = await httpApi.post(`/v1/stuff/${stuffId}/transform`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw projectLinkError(err)
    }
}

export async function clarifyToReference(stuffId) {
    return transformStuffToFile(stuffId)
}

export async function clarifyToSomeday(stuffId) {
    try {
        const res = await httpApi.patch(`/v1/stuff/${stuffId}`, {state: 'someday', add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function completeStuff(stuffId) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/complete`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function clarifyToTrash(stuffId) {
    return trashStuff(stuffId)
}

// ── Transform API ──

export async function transformStuffToFile(stuffId) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/transform`, {target: 'file'}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function transformActionToProject(actionId, outcome) {
    try {
        const body = {target: 'project', outcome, add_to_top: addToTop()}
        const res = await httpApi.post(`/v1/action/${actionId}/transform`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function transformActionToFile(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/transform`, {target: 'file'}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function transformProjectToAction(projectId) {
    try {
        const body = {target: 'action', add_to_top: addToTop()}
        const res = await httpApi.post(`/v1/project/${projectId}/transform`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function transformProjectToFile(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/transform`, {target: 'file'}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function transformFileToOriginal(fileId, target) {
    try {
        const res = await httpApi.post(`/v1/reference/files/${fileId}/transform`, {target, add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Action API ──

export async function addAction(data) {
    try {
        const body = {title: data.title}
        if (data.description) body.description = data.description
        if (data.project_id) body.project_id = data.project_id
        if (data.start_date) body.start_date = data.start_date
        if (data.start_time) body.start_time = data.start_time
        if (data.scheduled_date) body.scheduled_date = data.scheduled_date
        if (data.scheduled_time) body.scheduled_time = data.scheduled_time
        if (data.due_date) body.due_date = data.due_date
        if (data.due_time) body.due_time = data.due_time
        if (data.recurrence_rule) body.recurrence_rule = data.recurrence_rule
        if (data.waiting_for) body.waiting_for = data.waiting_for
        if (data.waiting_since) body.waiting_since = data.waiting_since
        if (data.comments_json) body.comments_json = data.comments_json
        if (data.tags !== undefined) body.tags = data.tags
        if (data.state) body.state = data.state
        if (data.scheduled_duration) body.scheduled_duration = data.scheduled_duration
        if (data.delegate_to_user_id) body.delegate_to_user_id = data.delegate_to_user_id
        if (data.delegate_to_email) body.delegate_to_email = data.delegate_to_email
        body.add_to_top = data.add_to_top ?? addToTop()

        const res = await httpApi.post('/v1/action', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateAction(actionId, data) {
    try {
        const body = {title: data.title}
        if (data.description !== undefined) body.description = data.description
        if (data.project_id) body.project_id = data.project_id
        if (data.start_date !== undefined) body.start_date = data.start_date
        if (data.start_time !== undefined) body.start_time = data.start_time
        if (data.scheduled_date !== undefined) body.scheduled_date = data.scheduled_date
        if (data.scheduled_time !== undefined) body.scheduled_time = data.scheduled_time
        if (data.due_date !== undefined) body.due_date = data.due_date
        if (data.due_time !== undefined) body.due_time = data.due_time
        if (data.recurrence_rule) body.recurrence_rule = data.recurrence_rule
        if (data.waiting_for) body.waiting_for = data.waiting_for
        if (data.waiting_since) body.waiting_since = data.waiting_since
        if (data.comments_json) body.comments_json = data.comments_json
        if (data.tags !== undefined) body.tags = data.tags
        if (data.reminders !== undefined) body.reminders = data.reminders

        const res = await httpApi.put(`/v1/action/${actionId}`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getAction(actionId) {
    try {
        const res = await httpApi.get(`/v1/action/${actionId}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listActions({limit = PAGE_SIZE, cursor = null, tags = null} = {}) {
    try {
        const params = {tz: liveTz()}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor
        if (tags) params.tags = tags

        const res = await httpApi.get('/v1/nextActions', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteAction(actionId) {
    try {
        const res = await httpApi.delete(`/v1/action/${actionId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function trashAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/trash`, {}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveAction(actionId, destination) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/move`, {destination}, {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveProjectAction(actionId, destination) {
    try {
        const res = await httpApi.post(`/v1/project/action/${actionId}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deferAction(actionId, type, date, time = null, duration = null, reminders = undefined) {
    try {
        const body = { type, date, add_to_top: addToTop() }
        if (time) body.time = time
        if (type === 'scheduled' && time && duration) body.duration = duration
        if (type === 'scheduled' && reminders !== undefined) body.reminders = reminders
        const res = await httpApi.post(`/v1/action/${actionId}/defer`, body, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function undeferAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/undefer`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function setDueDate(actionId, date, time = null) {
    try {
        const body = { date }
        if (time) body.time = time
        const res = await httpApi.post(`/v1/action/${actionId}/due`, body, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function clearDueDate(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/undue`, {}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Today API ──

export async function listTodayActions({limit = PAGE_SIZE, cursor = null, tags = null} = {}) {
    try {
        const params = {tz: liveTz()}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor
        if (tags) params.tags = tags

        const res = await httpApi.get('/v1/today', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function todayAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/today`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveTodayAction(actionId, position) {
    try {
        const res = await httpApi.post(`/v1/today/${actionId}/move`, {position}, {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getTodayActionByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/today/pos/${position}`, {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getActionByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/nextActions/pos/${position}`, {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function completeAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/complete`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function changeActionState(actionId, state, title) {
    try {
        // Use dedicated endpoints for specific states
        if (state === 'SOMEDAY') {
            const res = await httpApi.post(`/v1/action/${actionId}/someday`, {add_to_top: addToTop()}, {headers: authHeaders()})
            return res.data
        }
        if (state === 'TODAY') {
            const res = await httpApi.post(`/v1/action/${actionId}/today`, {add_to_top: addToTop()}, {headers: authHeaders()})
            return res.data
        }
        // For other states (NEXT, CALENDAR, WAITING), use PUT with title
        const res = await httpApi.put(`/v1/action/${actionId}`, {title, state}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function somedayAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/someday`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function somedayProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/someday`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Project API ──

export async function addProject(data) {
    try {
        const body = {title: data.title}
        if (data.description) body.description = data.description
        if (data.outcome) body.outcome = data.outcome
        if (data.tags !== undefined) body.tags = data.tags
        if (data.area_id) body.area_id = data.area_id
        if (data.goal_id) body.goal_id = data.goal_id
        body.add_to_top = addToTop()

        const res = await httpApi.post('/v1/project', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw projectLinkError(err)
    }
}

export async function updateProject(projectId, data) {
    try {
        const body = {title: data.title}
        if (data.description !== undefined) body.description = data.description
        if (data.outcome !== undefined) body.outcome = data.outcome
        if (data.next_action_id !== undefined) body.next_action_id = data.next_action_id
        if (data.tags !== undefined) body.tags = data.tags

        const res = await httpApi.put(`/v1/project/${projectId}`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getProject(projectId) {
    try {
        const res = await httpApi.get(`/v1/project/${projectId}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listProjects({limit = PAGE_SIZE, cursor = null, tags = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor
        if (tags) params.tags = tags

        const res = await httpApi.get('/v1/projects', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteProject(projectId) {
    try {
        const res = await httpApi.delete(`/v1/project/${projectId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function trashProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/trash`, {}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveProject(projectId, destination) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getProjectByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/projects/pos/${position}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function completeProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/complete`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listProjectActions(projectId, {limit = 100, cursor = null} = {}) {
    try {
        const params = {project_id: projectId}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/project/action', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Brainstorm canvas API ──

export async function getProjectCanvas(projectId) {
    try {
        const res = await httpApi.get(`/v1/project/${projectId}/canvas`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// keepalive goes through fetch — axios cannot keep a request alive past page unload
export async function saveProjectCanvas(projectId, body, {keepalive = false} = {}) {
    const url = `/v1/project/${projectId}/canvas`
    if (keepalive) {
        let res
        try {
            res = await fetch(`${httpApi.defaults.baseURL || ''}${url}`, {
                method: 'PUT',
                keepalive: true,
                headers: {...authHeaders(), 'Content-Type': 'application/json'},
                body: JSON.stringify(body),
            })
        } catch {
            throw {status: null, message: "No response from server. Check your connection."}
        }
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw {status: res.status, code: data.error, message: data.detail || data.error || `Server error (${res.status}).`}
        return data
    }
    try {
        const res = await httpApi.put(url, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw {...normalizeError(err, {quiet: true}), code: err.response?.data?.error}
    }
}

// ── Horizons of Focus API ──

export async function getHorizons() {
    try {
        const res = await httpApi.get('/v1/horizons', {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function createHorizonItem({level, title, position = undefined}) {
    try {
        const body = {level, title}
        if (position !== undefined) body.position = position
        const res = await httpApi.post('/v1/horizons/items', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw {...normalizeError(err), code: err.response?.data?.error}
    }
}

export async function updateHorizonItem(itemId, title) {
    try {
        const res = await httpApi.put(`/v1/horizons/items/${itemId}`, {title}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw {...normalizeError(err), code: err.response?.data?.error}
    }
}

export async function moveHorizonItem(itemId, destination) {
    try {
        const res = await httpApi.post(`/v1/horizons/items/${itemId}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteHorizonItem(itemId, moveTo = null) {
    try {
        const params = moveTo ? {move_to: moveTo} : {}
        const res = await httpApi.delete(`/v1/horizons/items/${itemId}`, {params, headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw {...normalizeError(err), code: err.response?.data?.error}
    }
}

export async function markHorizonsReviewed(levels) {
    try {
        const res = await httpApi.post('/v1/horizons/reviewed', {levels}, {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

// patch carries only the changed key: {area_id} or {goal_id}; null clears it
export async function setProjectHorizon(projectId, patch) {
    try {
        const res = await httpApi.put(`/v1/project/${projectId}/horizon`, patch, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw {...normalizeError(err), code: err.response?.data?.error}
    }
}

// ── Project Templates API ──

function templateError(err) {
    return {...normalizeError(err), code: err.response?.data?.error}
}

export async function listProjectTemplates({limit = PAGE_SIZE, cursor = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/projectTemplates', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

export async function getProjectTemplate(templateId) {
    try {
        const res = await httpApi.get(`/v1/projectTemplates/${templateId}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

export async function saveProjectAsTemplate(projectId) {
    try {
        const res = await httpApi.post('/v1/projectTemplates', {project_id: projectId}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

export async function renameProjectTemplate(templateId, name) {
    try {
        const res = await httpApi.put(`/v1/projectTemplates/${templateId}`, {name}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw templateError(err)
    }
}

export async function deleteProjectTemplate(templateId) {
    try {
        const res = await httpApi.delete(`/v1/projectTemplates/${templateId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw templateError(err)
    }
}

export async function addTemplateAction(templateId, {title, description = null}) {
    try {
        const body = {title}
        if (description) body.description = description
        const res = await httpApi.post(`/v1/projectTemplates/${templateId}/actions`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

// data carries only the changed keys: {title} and/or {description}; '' clears the description
export async function updateTemplateAction(templateId, actionId, data) {
    try {
        const res = await httpApi.put(`/v1/projectTemplates/${templateId}/actions/${actionId}`, data, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw templateError(err)
    }
}

export async function deleteTemplateAction(templateId, actionId) {
    try {
        const res = await httpApi.delete(`/v1/projectTemplates/${templateId}/actions/${actionId}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw templateError(err)
    }
}

export async function moveTemplateAction(templateId, actionId, destination) {
    try {
        const res = await httpApi.post(`/v1/projectTemplates/${templateId}/actions/${actionId}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw templateError(err)
    }
}

export async function instantiateProjectTemplate(templateId, {title, outcome}) {
    try {
        const res = await httpApi.post(`/v1/projectTemplates/${templateId}/instantiate`, {title, outcome}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

export async function listTemplateTargets(templateId) {
    try {
        const res = await httpApi.get(`/v1/projectTemplates/${templateId}/targets`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

export async function appendProjectTemplate(templateId, projectId) {
    try {
        const res = await httpApi.post(`/v1/projectTemplates/${templateId}/append`, {project_id: projectId}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw templateError(err)
    }
}

// ── Someday API ──

export async function listSomeday({limit = PAGE_SIZE, cursor = null, tags = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor
        if (tags) params.tags = tags

        const res = await httpApi.get('/v1/someday', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveSomeday(itemId, destination) {
    try {
        const res = await httpApi.post(`/v1/someday/${itemId}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getSomedayByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/someday/pos/${position}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function activateStuff(stuffId) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/activate`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function activateAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/activate`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function activateProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/activate`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Completed API ──

export async function listCompleted({limit = PAGE_SIZE, cursor = null} = {}) {
    try {
        const params = {tz: liveTz()}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/completed', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// Aggregated completion time-series bucketed in caller's local tz; tz required (backend 400s without it).
export async function getCompletedStats() {
    try {
        const res = await httpApi.get('/v1/completed/stats', {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listProjectCompleted(projectId, {limit = 20, cursor = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get(`/v1/project/${projectId}/completed`, {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getCompletedByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/completed/pos/${position}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Uncomplete API ──

export async function uncompleteStuff(stuffId) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/uncomplete`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function uncompleteAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/uncomplete`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function uncompleteProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/uncomplete`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Waiting For API ──

export async function listWaiting({limit = PAGE_SIZE, cursor = null, tags = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor
        if (tags) params.tags = tags

        const res = await httpApi.get('/v1/waiting', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getWaitingByPosition(position) {
    try {
        const res = await httpApi.get(`/v1/waiting/pos/${position}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveWaitingPosition(actionId, position) {
    try {
        const res = await httpApi.post(`/v1/waiting/${actionId}/move`, {position}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function waitAction(actionId, waitingFor) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/wait`, {waiting_for: waitingFor, add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function delegateAction(actionId, userId, email) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/delegate`, {user_id: userId, email}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function unwaitAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/unwait`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Calendar API ──

export async function listCalendar({ start, end }) {
    try {
        const params = { start, end }
        const res = await httpApi.get('/v1/calendar', { params, headers: authHeaders() })
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getCalendarDensity({ start, end }) {
    try {
        const params = { start, end }
        const res = await httpApi.get('/v1/calendar/density', { params, headers: authHeaders() })
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Trash API ──

export async function listTrash({limit = PAGE_SIZE, cursor = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/trash', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function emptyTrash() {
    try {
        const res = await httpApi.delete('/v1/trash/empty', {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function restoreStuff(stuffId) {
    try {
        const res = await httpApi.post(`/v1/stuff/${stuffId}/restore`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function restoreAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/restore`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function restoreProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/restore`, {add_to_top: addToTop()}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Reference API ──

export async function createRefFolder({name, parent_id = null, side = 'local'}) {
    try {
        const body = {name, side}
        if (parent_id) body.parent_id = parent_id
        const res = await httpApi.post('/v1/reference/folders', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listRefFolders(parent_id = null, side = 'local') {
    try {
        const params = {side}
        if (parent_id) params.parent_id = parent_id
        const res = await httpApi.get('/v1/reference/folders', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getRefFolder(id) {
    try {
        const res = await httpApi.get(`/v1/reference/folders/${id}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateRefFolder(id, {name, parent_id}) {
    try {
        const body = {}
        if (name !== undefined) body.name = name
        if (parent_id !== undefined) body.parent_id = parent_id
        const res = await httpApi.patch(`/v1/reference/folders/${id}`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteRefFolder(id) {
    try {
        const res = await httpApi.delete(`/v1/reference/folders/${id}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function uploadRefFile(file, folder_id = null, onProgress = null, side = 'local') {
    try {
        const formData = new FormData()
        formData.append('file', file)
        if (folder_id) formData.append('folder_id', folder_id)
        formData.append('side', side)

        const res = await httpApi.post('/v1/reference/files', formData, {
            headers: authHeaders(),
            onUploadProgress: onProgress ? (e) => {
                const pct = Math.round((e.loaded * 100) / (e.total || 1))
                onProgress(pct)
            } : undefined,
        })
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listRefFiles({folder_id = null, type = null, q = null, limit = PAGE_SIZE, offset = 0, side = 'local'} = {}) {
    try {
        const params = {limit, offset, side}
        if (folder_id) params.folder_id = folder_id
        if (type) params.type = type
        if (q) params.q = q
        const res = await httpApi.get('/v1/reference/files', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getRefFile(id) {
    try {
        const res = await httpApi.get(`/v1/reference/files/${id}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateRefFile(id, {name, folder_id}) {
    try {
        const body = {}
        if (name !== undefined) body.name = name
        if (folder_id !== undefined) body.folder_id = folder_id
        const res = await httpApi.patch(`/v1/reference/files/${id}`, body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function trashRefFile(id) {
    try {
        const res = await httpApi.delete(`/v1/reference/files/${id}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function downloadRefFile(id) {
    try {
        const res = await httpApi.get(`/v1/reference/files/${id}/download`, {
            headers: authHeaders(),
            responseType: 'blob',
        })
        return res.data
    } catch (err) {
        throw normalizeError(await parseBlobError(err))
    }
}

export async function previewRefFile(id) {
    try {
        const res = await httpApi.get(`/v1/reference/files/${id}/preview`, {
            headers: authHeaders(),
            responseType: 'blob',
        })
        return res.data
    } catch (err) {
        throw normalizeError(await parseBlobError(err))
    }
}

export async function getRefQuota() {
    try {
        const res = await httpApi.get('/v1/reference/quota', {headers: authHeaders()})
        // Kept for the offline capture pre-check
        if (res.data?.attachment_limits) {
            localStorage.setItem('attachment_limits', JSON.stringify({
                user_id: authModel().currentUser.value?.id,
                limits: res.data.attachment_limits,
            }))
        }
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listRefTrash({limit = PAGE_SIZE, offset = 0, side = 'local'} = {}) {
    try {
        const params = {limit, offset, side}
        const res = await httpApi.get('/v1/reference/trash', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function restoreRefFile(id) {
    try {
        const res = await httpApi.post(`/v1/reference/trash/${id}/restore`, {}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function permanentDeleteRefFile(id) {
    try {
        const res = await httpApi.delete(`/v1/reference/trash/${id}`, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function emptyRefTrash(side = 'local') {
    try {
        const res = await httpApi.delete('/v1/reference/trash', {params: {side}, headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getRefSides() {
    try {
        const res = await httpApi.get('/v1/reference/sides', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveRefFileSide(id, side) {
    try {
        const res = await httpApi.post(`/v1/reference/files/${id}/move-side`, {side}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err, {storageHint: 'side'})
    }
}

export async function moveRefFolderSide(id, side) {
    try {
        const res = await httpApi.post(`/v1/reference/folders/${id}/move-side`, {side}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err, {storageHint: 'side'})
    }
}

// ── Tags API ──

export async function getTags() {
    try {
        const res = await httpApi.get('/v1/tags', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Comments API ──

export async function listComments(entityType, itemId, {limit = 50, cursor = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get(`/v1/${entityType}/${itemId}/comments`, {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function createComment(entityType, itemId, message) {
    try {
        const res = await httpApi.post(`/v1/${entityType}/${itemId}/comments`, {message}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Attachments API ──

export async function listAttachments(entityType, itemId) {
    try {
        const res = await httpApi.get(`/v1/${entityType}/${itemId}/attachments`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function uploadAttachment(entityType, itemId, file, onProgress = null, {quiet = false} = {}) {
    try {
        const formData = new FormData()
        formData.append('file', file)
        const res = await httpApi.post(`/v1/${entityType}/${itemId}/attachments`, formData, {
            headers: authHeaders(),
            onUploadProgress: onProgress ? (e) => {
                const pct = Math.round((e.loaded * 100) / (e.total || 1))
                onProgress(pct)
            } : undefined,
        })
        return res.data
    } catch (err) {
        throw normalizeError(err, {quiet})
    }
}

export async function downloadAttachment(entityType, itemId, attachmentId) {
    try {
        return await httpApi.get(
            `/v1/${entityType}/${itemId}/attachments/${attachmentId}/download`,
            {headers: authHeaders(), responseType: 'blob'}
        )
    } catch (err) {
        throw normalizeError(await parseBlobError(err))
    }
}

export async function replaceAttachment(entityType, itemId, attachmentId, file, onProgress = null) {
    try {
        const formData = new FormData()
        formData.append('file', file)
        const res = await httpApi.put(
            `/v1/${entityType}/${itemId}/attachments/${attachmentId}`, formData,
            {
                headers: authHeaders(),
                onUploadProgress: onProgress ? (e) => {
                    const pct = Math.round((e.loaded * 100) / (e.total || 1))
                    onProgress(pct)
                } : undefined,
            }
        )
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteAttachment(entityType, itemId, attachmentId) {
    try {
        await httpApi.delete(
            `/v1/${entityType}/${itemId}/attachments/${attachmentId}`,
            {headers: authHeaders()}
        )
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listAllAttachments({limit = PAGE_SIZE, offset = 0, side = 'local'} = {}) {
    try {
        const res = await httpApi.get('/v1/reference/attachments', {
            headers: authHeaders(),
            params: {limit, offset, side},
        })
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Settings API ──

export async function getSettings() {
    try {
        const res = await httpApi.get('/v1/user/settings', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateSettings(settings) {
    try {
        const res = await httpApi.put('/v1/user/settings', settings, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Recurring API ──

export async function listRecurring() {
    try {
        const res = await httpApi.get('/v1/recurring', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function createRecurring(data) {
    try {
        const res = await httpApi.post('/v1/recurring', data, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getRecurring(id) {
    try {
        const res = await httpApi.get(`/v1/recurring/${id}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateRecurring(id, data) {
    try {
        const res = await httpApi.put(`/v1/recurring/${id}`, data, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteRecurring(id, deleteActiveInstance = false) {
    try {
        const params = {}
        if (deleteActiveInstance) params.delete_active_instance = true
        const res = await httpApi.delete(`/v1/recurring/${id}`, {params, headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function spawnRecurring(id) {
    try {
        const res = await httpApi.post(`/v1/recurring/${id}/spawn`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function deleteRecurringInstance(id) {
    try {
        const res = await httpApi.post(`/v1/recurring/${id}/instance/delete`, {}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function moveRecurring(id, destination) {
    try {
        const res = await httpApi.post(`/v1/recurring/${id}/move`, {destination}, {headers: authHeaders()})
        return res.data || true
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Stats API ──

export async function getStats() {
    try {
        const res = await httpApi.get('/v1/stats/count', {params: {tz: liveTz()}, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Overdue API ──

export async function listOverdue({limit = PAGE_SIZE, cursor = null} = {}) {
    try {
        const params = {tz: liveTz()}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/overdue', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Google Auth API ──

export async function googleAuth(idToken) {
    try {
        const res = await httpApi.post('/v1/user/google-auth', {id_token: idToken})
        const data = res.data

        if (!data.access_token || !data.refresh_token) {
            // noinspection ExceptionCaughtLocallyJS
            throw new Error('Unexpected response from server')
        }

        localStorage.setItem('auth_token', data.access_token)
        localStorage.setItem('refresh_token', data.refresh_token)
        if (data.refresh_token_hash) localStorage.setItem('refresh_token_hash', data.refresh_token_hash)

        return data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function googleSso(code, codeVerifier, signup = {}) {
    return ssoSignIn('/v1/user/google-sso', {code, code_verifier: codeVerifier, tz: liveTz(), ...signupFields(signup)})
}

export async function appleSso(code, nonce, name, signup = {}) {
    return ssoSignIn('/v1/user/apple-sso', {code, nonce, ...(name ? {name} : {}), tz: liveTz(), ...signupFields(signup)})
}

async function ssoSignIn(path, body) {
    try {
        const res = await httpApi.post(path, body)
        const data = res.data

        if (!data.access_token || !data.refresh_token) {
            // noinspection ExceptionCaughtLocallyJS
            throw new Error('Unexpected response from server')
        }

        localStorage.setItem('auth_token', data.access_token)
        localStorage.setItem('refresh_token', data.refresh_token)
        if (data.refresh_token_hash) localStorage.setItem('refresh_token_hash', data.refresh_token_hash)

        return data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Google Connection API ──

function googleConnectError(err) {
    const normalized = normalizeError(err)
    if (normalized.status === 403) upgradeModel().show({message: normalized.message})
    return normalized
}

export async function getGoogleStatus() {
    try {
        const res = await httpApi.get('/v1/google/status', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// `returnTo` — where the /google/:feature callback lands instead of Settings
export async function startGoogleConnect(feature, returnTo = null) {
    try {
        if (returnTo) sessionStorage.setItem('google_connect_return', JSON.stringify({feature, path: returnTo}))
        else sessionStorage.removeItem('google_connect_return')
        const res = await httpApi.get(`/v1/google/${feature}/consent-url`, {headers: authHeaders()})
        window.location.assign(res.data.url)
    } catch (err) {
        throw googleConnectError(err)
    }
}

export async function completeGoogleConnect(feature, code, state) {
    try {
        const params = feature === 'calendar' ? {tz: liveTz()} : {}
        const res = await httpApi.post(`/v1/google/${feature}/callback`, {code, state}, {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw googleConnectError(err)
    }
}

export async function disconnectGoogle(feature) {
    try {
        const res = await httpApi.post(`/v1/google/${feature}/disconnect`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Storage Settings API ──

export async function getStorageSettings() {
    try {
        const res = await httpApi.get('/v1/storage/settings', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateStorageSettings(attachmentsDestination) {
    try {
        const res = await httpApi.put('/v1/storage/settings', {attachments_destination: attachmentsDestination}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Calendar Sync API ──

export async function listGoogleCalendars() {
    try {
        const res = await httpApi.get('/v1/calendar/calendars', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function selectGoogleCalendar(calendarId) {
    try {
        const res = await httpApi.put('/v1/calendar/selected', {calendar_id: calendarId}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function createWnaCalendar() {
    try {
        const res = await httpApi.post('/v1/calendar/wna-calendar', {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw googleConnectError(err)
    }
}

export async function syncCalendarNow() {
    try {
        const res = await httpApi.post('/v1/calendar/sync', {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Engage API ──

export async function getEngage({tags = null} = {}) {
    try {
        const params = {tz: liveTz()}
        if (tags) params.tags = tags

        const res = await httpApi.get('/v1/engage', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Connections (Team Tier Only) ──

export async function inviteConnection(email) {
    try {
        const res = await httpApi.post('/v1/connections/invite', {email}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function acceptConnectionInvite(id) {
    try {
        const res = await httpApi.post(`/v1/connections/${id}/accept`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function declineConnectionInvite(id) {
    try {
        const res = await httpApi.post(`/v1/connections/${id}/decline`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listConnections() {
    try {
        const res = await httpApi.get('/v1/connections', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listPendingConnections() {
    try {
        const res = await httpApi.get('/v1/connections/pending', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function removeConnection(id) {
    try {
        const res = await httpApi.delete(`/v1/connections/${id}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Shared Projects (Team Tier Only) ──

export async function shareProject(projectId, members) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/share`, {members}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function unshareProject(projectId) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/unshare`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function listProjectMembers(projectId) {
    try {
        const res = await httpApi.get(`/v1/project/${projectId}/members`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function addProjectMember(projectId, userId, role) {
    try {
        const res = await httpApi.post(`/v1/project/${projectId}/members`, {user_id: userId, role}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function updateProjectMemberRole(projectId, userId, role) {
    try {
        const res = await httpApi.patch(`/v1/project/${projectId}/members/${userId}`, {role}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function removeProjectMember(projectId, userId) {
    try {
        const res = await httpApi.delete(`/v1/project/${projectId}/members/${userId}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function assignAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/assign`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function unassignAction(actionId) {
    try {
        const res = await httpApi.post(`/v1/action/${actionId}/unassign`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── In-App Notifications ──

export async function listNotifications({limit = 20, cursor = null} = {}) {
    try {
        const params = {}
        if (limit) params.limit = limit
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/notifications', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function markNotificationRead(id) {
    try {
        const res = await httpApi.post(`/v1/notifications/${id}/read`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function markNotificationsRead(ids) {
    try {
        const res = await httpApi.post('/v1/notifications/read', {ids}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getUnreadNotificationCount() {
    try {
        const res = await httpApi.get('/v1/notifications/unread-count', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Search API ──

export async function searchItems({q, types = [], limit, cursor = null}) {
    try {
        const params = {q, limit}
        if (types.length) params.types = types.join(',')
        if (cursor) params.cursor = cursor

        const res = await httpApi.get('/v1/search', {params, headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

// ── Payments API ──

// Public plan catalog — no auth, not gated by the payments flag
export async function getPublicPlans() {
    try {
        const res = await httpApi.get('/v1/payments/plans')
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function subscribePayment({plan, billingPeriod, billingCountry, billingState = '', billingName = '', billingAddress1 = '', billingAddress2 = '', billingZip = '', billingCity = '', termsVersion, termsAccepted = false}) {
    try {
        const res = await httpApi.post('/v1/payments/subscribe', {
            plan,
            billing_period: billingPeriod,
            billing_country: billingCountry,
            billing_state: billingState,
            billing_name: billingName,
            billing_address1: billingAddress1,
            billing_address2: billingAddress2,
            billing_zip: billingZip,
            billing_city: billingCity,
            terms_version: termsVersion,
            terms_accepted: termsAccepted,
        }, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getPaymentStatus() {
    try {
        const res = await httpApi.get('/v1/payments/status', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function cancelSubscription() {
    try {
        const res = await httpApi.post('/v1/payments/cancel', {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getPaymentHistory() {
    try {
        const res = await httpApi.get('/v1/payments/history', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getInvoiceHtml(id) {
    try {
        const res = await httpApi.get(`/v1/payments/invoices/${id}/html`, {headers: authHeaders(), responseType: 'text'})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getCreditNoteHtml(id) {
    try {
        const res = await httpApi.get(`/v1/payments/credit-notes/${id}/html`, {headers: authHeaders(), responseType: 'text'})
        return res.data
    } catch (err) {
        throw normalizeError(err)
    }
}

export async function getCreditPacks() {
    try {
        const res = await httpApi.get('/v1/payments/credit-packs', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw {...normalizeError(err), code: err.response?.data?.error}
    }
}

export async function checkoutCreditPack({packId, billingCountry, billingState = '', billingName = '', billingAddress1 = '', billingAddress2 = '', billingZip = '', billingCity = '', termsVersion, termsAccepted = false}) {
    try {
        const res = await httpApi.post('/v1/payments/credit-packs/checkout', {
            pack_id: packId,
            billing_country: billingCountry,
            billing_state: billingState,
            billing_name: billingName,
            billing_address1: billingAddress1,
            billing_address2: billingAddress2,
            billing_zip: billingZip,
            billing_city: billingCity,
            terms_version: termsVersion,
            terms_accepted: termsAccepted,
        }, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw {...normalizeError(err), code: err.response?.data?.error}
    }
}

// ── AI Assistant API ──

// The error body carries more than its code (monthly_resets_at, model_name, max_chars)
function assistantError(err) {
    const data = err.response?.data || {}
    return {...normalizeError(err), code: data.error, data}
}

export async function getAssistant() {
    try {
        const res = await httpApi.get('/v1/assistant', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function setAssistantModel(modelId) {
    try {
        const res = await httpApi.put('/v1/assistant/model', {model_id: modelId}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function getAssistantConversation() {
    try {
        const res = await httpApi.get('/v1/assistant/conversation', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function deleteAssistantConversation() {
    try {
        await httpApi.delete('/v1/assistant/conversation', {headers: authHeaders()})
    } catch (err) {
        throw assistantError(err)
    }
}

export async function sendAssistantMessage({text, pastedText = '', place = null}) {
    try {
        const body = {text, timezone: liveTz()}
        if (pastedText) body.pasted_text = pastedText
        if (place) body.place = place
        const res = await httpApi.post('/v1/assistant/messages', body, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function getAssistantRequest(id) {
    try {
        const res = await httpApi.get(`/v1/assistant/requests/${id}`, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function stopAssistantRequest(id) {
    try {
        const res = await httpApi.post(`/v1/assistant/requests/${id}/stop`, {}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function getAssistantMemory() {
    try {
        const res = await httpApi.get('/v1/assistant/memory', {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function saveAssistantMemory(text) {
    try {
        const res = await httpApi.put('/v1/assistant/memory', {text}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

export async function clearAssistantMemory() {
    try {
        await httpApi.delete('/v1/assistant/memory', {headers: authHeaders()})
    } catch (err) {
        throw assistantError(err)
    }
}

export async function startCanvasConvert(projectId) {
    try {
        const res = await httpApi.post('/v1/assistant/canvas-convert', {project_id: projectId}, {headers: authHeaders()})
        return res.data
    } catch (err) {
        throw assistantError(err)
    }
}

const apiClient = {
    loginUser,
    registerUser,
    recordVisit,
    refreshToken,
    getPublicFlags,
    getUser,
    updateUserName,
    uploadUserPicture,
    removeUserPicture,
    forgotPassword,
    resetPassword,
    deleteUser,
    changePassword,
    listSessions,
    revokeSession,
    revokeAllSessions,
    getOauthRequest,
    approveOauthRequest,
    denyOauthRequest,
    listAiApps,
    removeAiApp,
    logoutUser,
    addStuff,
    updateStuff,
    getStuff,
    getStuffByPosition,
    deleteStuff,
    trashStuff,
    moveStuff,
    listStuff,
    // Clarify API stubs
    clarifyToAction,
    clarifyToProject,
    clarifyToReference,
    clarifyToSomeday,
    completeStuff,
    clarifyToTrash,
    // Transform API
    transformStuffToFile,
    transformActionToProject,
    transformActionToFile,
    transformProjectToAction,
    transformProjectToFile,
    transformFileToOriginal,
    addAction,
    updateAction,
    getAction,
    listActions,
    deleteAction,
    trashAction,
    moveAction,
    moveProjectAction,
    getActionByPosition,
    completeAction,
    changeActionState,
    deferAction,
    undeferAction,
    setDueDate,
    clearDueDate,
    somedayAction,
    somedayProject,
    // Today API
    listTodayActions,
    todayAction,
    moveTodayAction,
    getTodayActionByPosition,
    // Project API
    addProject,
    updateProject,
    getProject,
    listProjects,
    deleteProject,
    trashProject,
    moveProject,
    getProjectByPosition,
    completeProject,
    listProjectActions,
    getProjectCanvas,
    saveProjectCanvas,
    // Horizons of Focus API
    getHorizons,
    createHorizonItem,
    updateHorizonItem,
    moveHorizonItem,
    deleteHorizonItem,
    markHorizonsReviewed,
    setProjectHorizon,
    // Project Templates API
    listProjectTemplates,
    getProjectTemplate,
    saveProjectAsTemplate,
    renameProjectTemplate,
    deleteProjectTemplate,
    addTemplateAction,
    updateTemplateAction,
    deleteTemplateAction,
    moveTemplateAction,
    instantiateProjectTemplate,
    listTemplateTargets,
    appendProjectTemplate,
    listSomeday,
    moveSomeday,
    getSomedayByPosition,
    activateStuff,
    activateAction,
    activateProject,
    listTrash,
    emptyTrash,
    restoreStuff,
    restoreAction,
    restoreProject,
    listCompleted,
    getCompletedStats,
    listProjectCompleted,
    getCompletedByPosition,
    uncompleteStuff,
    uncompleteAction,
    uncompleteProject,
    listCalendar,
    getCalendarDensity,
    // Waiting For API
    listWaiting,
    getWaitingByPosition,
    moveWaitingPosition,
    waitAction,
    unwaitAction,
    delegateAction,
    // Tags API
    getTags,
    // Settings API
    getSettings,
    updateSettings,
    // Reference API
    createRefFolder,
    listRefFolders,
    getRefFolder,
    updateRefFolder,
    deleteRefFolder,
    uploadRefFile,
    listRefFiles,
    getRefFile,
    updateRefFile,
    trashRefFile,
    downloadRefFile,
    previewRefFile,
    getRefQuota,
    listRefTrash,
    restoreRefFile,
    permanentDeleteRefFile,
    emptyRefTrash,
    getRefSides,
    moveRefFileSide,
    moveRefFolderSide,
    // Comments API
    listComments,
    createComment,
    // Attachments API
    listAttachments,
    uploadAttachment,
    downloadAttachment,
    replaceAttachment,
    deleteAttachment,
    listAllAttachments,
    // Recurring API
    listRecurring,
    createRecurring,
    getRecurring,
    updateRecurring,
    deleteRecurring,
    spawnRecurring,
    deleteRecurringInstance,
    moveRecurring,
    // Stats API
    getStats,
    // Overdue API
    listOverdue,
    // Engage API
    getEngage,
    // Email verification API
    verifyEmail,
    resendVerification,
    checkVerificationStatus,
    // Notification API
    getNotificationSettings,
    updateNotificationSettings,
    getPushConfig,
    putPushSubscription,
    deletePushSubscription,
    // Google Auth API
    googleAuth,
    googleSso,
    appleSso,
    // Google Connection API
    getGoogleStatus,
    startGoogleConnect,
    completeGoogleConnect,
    disconnectGoogle,
    getStorageSettings,
    updateStorageSettings,
    // Calendar Sync API
    listGoogleCalendars,
    selectGoogleCalendar,
    createWnaCalendar,
    syncCalendarNow,
    // Connections API
    inviteConnection,
    acceptConnectionInvite,
    declineConnectionInvite,
    listConnections,
    listPendingConnections,
    removeConnection,
    // Shared Projects API
    shareProject,
    unshareProject,
    listProjectMembers,
    addProjectMember,
    updateProjectMemberRole,
    removeProjectMember,
    assignAction,
    unassignAction,
    // In-App Notifications API
    listNotifications,
    markNotificationRead,
    markNotificationsRead,
    getUnreadNotificationCount,
    // Search API
    searchItems,
}

export default apiClient
