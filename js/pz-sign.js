/* Adds a short-lived permission to uploads of people pictures. Load before any upload code. */
(function () {
  'use strict';
  var HOST = /^https:\/\/img\.photozonegraphy\.com\/?$/;
  var PEOPLE = /^(people|staff|staff-profile|staff-gallery|amb-profile|amb-gallery|juror[a-zA-Z0-9_-]*)\//;
  var open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send;
  window.pzTicket = function (key) {
    var fd = new FormData(); fd.append('a', 'ticket'); fd.append('key', key);
    return fetch('/people_api', { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); });
  };
  XMLHttpRequest.prototype.open = function (method, url) { this.__pz = method === 'POST' && HOST.test(String(url)); return open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (body) {
    var xhr = this, key = this.__pz && body instanceof FormData ? String(body.get('key') || '') : '';
    if (!PEOPLE.test(key)) return send.apply(xhr, arguments);
    window.pzTicket(key).then(function (t) {
      if (t && t.ok && t.sig) { body.set('exp', t.exp); body.set('sig', t.sig); }
      send.call(xhr, body);
    }).catch(function () { send.call(xhr, body); });
  };
})();
