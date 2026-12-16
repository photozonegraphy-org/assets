(function (root) {
    'use strict';
    function plan({ s, has, issue, submit }) {
        const time = s.replace(/(?:crop|ratio)\s*\d+\s*:\s*\d+/g, '').match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/);
        let date = null;
        if (submit && has(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|next|week|month|tonight|yesterday)\b|\d+-\d+-\d+/)) return issue('Choose a date in Schedule upload, or say “schedule tomorrow at 8 pm”.');
        if (submit && !time && has(/\b(?:at \d+|am|pm)\b|\b\d+:\d+\b/) && !has(/\bcrop\b/)) return issue('Check the time, for example 8:30 pm.');
        if (time && submit) {
            const hh = +(time[1] || time[4]), mm = +(time[2] || time[5] || 0);
            if (mm > 59 || (time[3] && (hh < 1 || hh > 12))) return issue('Check the time, for example 8:30 pm.');
            const d = new Date(); if (has(/\btomorrow\b/)) d.setDate(d.getDate() + 1);
            d.setHours(time[3] ? hh % 12 + (time[3] === 'pm' ? 12 : 0) : hh, mm, 0, 0);
            if (+d <= Date.now() && has(/\btoday\b/)) return issue('Choose a time later today.');
            if (+d <= Date.now()) d.setDate(d.getDate() + 1);
            date = new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        }
        if (submit && has(/\btomorrow\b/) && !time) return issue('Include a time, for example “schedule tomorrow at 8 pm”.');
        return { date };
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = plan; else root.PZSchedulePlan = plan;
})(globalThis);
