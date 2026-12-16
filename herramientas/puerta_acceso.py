#!/usr/bin/env python3
"""Operaciones de update_workflow que ponen la puerta de acceso TaloX delante de cada webhook.

Criterio (obligatorio para todo webhook que use un consultor):
  - El webhook llama a talox-autorizar con la credencial de servicio y manda la sesión (Authorization)
    o el pase de pantalla (?tx=...). Si no está autorizado no se ejecuta nada.
  - Pantalla (tipo "html"): sin acceso muestra "Abrí esta pantalla desde TaloX" con el botón que pasa
    por acceso/ir.html. Las páginas servidas cargan acceso/pantalla.js al principio del <head>.
  - Acción con respuesta propia (tipo "json"): 401 con mensaje claro.
  - Acción en modo lastNode (tipo "json_last"): la última salida es {ok:false, ...}.

Uso: python3 gate_ops.py spec.json > ops.json
spec = {"webhooks": [{"name", "tipo", "corto", "targets", "pos"}], "html_nodes": {"nodo": "campo"}}
"""
import json
import sys
import uuid

SUPA_CRED = {"supabaseApi": {"id": "Tuqh7cQlAUCl8qSS", "name": "Supabase xternum-conocimiento (LSD)"}}
PANTALLA_JS = "https://lsd-xternum.github.io/talox-chat/acceso/pantalla.js?v=1"
IR = "https://lsd-xternum.github.io/talox-chat/acceso/ir.html?a="
MSG_JSON = ("Tu acceso a esta pantalla venció o no es válido. Volvé a abrirla desde el muro de TaloX; "
            "no se guardó nada.")


def puerta_html(webhook):
    return (
        "=<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
        "<title>TaloX · XTERNUM</title><style>html{height:100%}body{margin:0;min-height:100%;display:flex;align-items:center;justify-content:center;"
        "background:#f3f4f6;font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:#1c2230}.c{background:#fff;border:1px solid #d9dce3;"
        "border-radius:14px;padding:28px 30px;max-width:440px;margin:16px}h1{font-size:20px;margin:0 0 8px}p{margin:0 0 18px;color:#4a5263}"
        "a.b{display:inline-block;background:#1c2230;color:#fff;border-radius:8px;padding:11px 18px;font-weight:600;text-decoration:none}</style></head>"
        "<body><div class=\"c\"><h1>Abrí esta pantalla desde TaloX</h1><p>{{ $json.motivo === 'pase_vencido' ? "
        "'El acceso a esta pantalla venció. Tocá el botón para volver a abrirla con tu sesión.' : "
        "'Esta pantalla se abre con tu sesión de TaloX. Tocá el botón para entrar.' }}</p>"
        "<a class=\"b\" target=\"_top\" href=\"{{ (function () { const w = $('" + webhook + "').first().json; "
        "const q = Object.keys(w.query || {}).filter(k => k !== 'tx').map(k => encodeURIComponent(k) + '=' + encodeURIComponent(w.query[k])).join('&'); "
        "return '" + IR + "' + encodeURIComponent(w.webhookUrl + (q ? '?' + q : '')); })() }}\">Abrir con mi sesión de TaloX</a>"
        "</div></body></html>"
    )


def ops_para(spec):
    ops = []
    for w in spec["webhooks"]:
        n, c = w["name"], w["corto"]
        x, y = w.get("pos", [0, 0])
        aut, si, ent, neg = f"Autorizar ({c})", f"¿Autorizado? ({c})", f"Entrada ({c})", f"Sin sesión ({c})"
        for t in w["targets"]:
            ops.append({"type": "removeConnection", "source": n, "target": t})
        ops.append({"type": "addNode", "node": {
            "name": aut, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [x + 120, y - 160],
            "parameters": {
                "method": "POST",
                "url": "https://afukapkxnllsqbrmjbig.supabase.co/functions/v1/talox-autorizar",
                "authentication": "predefinedCredentialType", "nodeCredentialType": "supabaseApi",
                "sendBody": True, "specifyBody": "json",
                "jsonBody": "={{ JSON.stringify({ sesion: ($json.headers && $json.headers.authorization) || '', pase: ($json.query && $json.query.tx) || '' }) }}",
                "options": {}},
            "credentials": SUPA_CRED}})
        ops.append({"type": "setNodeSettings", "nodeName": aut, "settings": {"onError": "continueRegularOutput"}})
        ops.append({"type": "addNode", "node": {
            "name": si, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [x + 320, y - 160],
            "parameters": {"conditions": {
                "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
                "conditions": [{"id": str(uuid.uuid4()), "leftValue": "={{ $json.autorizado === true }}", "rightValue": "",
                                "operator": {"type": "boolean", "operation": "true", "singleValue": True}}],
                "combinator": "and"}, "options": {}}}})
        ops.append({"type": "addNode", "node": {
            "name": ent, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [x + 520, y - 220],
            "parameters": {"jsCode": f"// Acceso verificado por talox-autorizar: sigue el pedido original del webhook.\nreturn $('{n}').all();"}}})
        pos_neg = [x + 520, y - 90]
        if w["tipo"] == "html":
            neg_node = {"name": neg, "type": "n8n-nodes-base.respondToWebhook", "typeVersion": 1.1, "position": pos_neg,
                        "parameters": {"respondWith": "text", "responseBody": puerta_html(n), "options": {
                            "responseCode": 200,
                            "responseHeaders": {"entries": [
                                {"name": "Content-Type", "value": "text/html; charset=utf-8"},
                                {"name": "Cache-Control", "value": "no-store"}]}}}}
        elif w["tipo"] == "json":
            neg_node = {"name": neg, "type": "n8n-nodes-base.respondToWebhook", "typeVersion": 1.1, "position": pos_neg,
                        "parameters": {"respondWith": "json",
                                       "responseBody": "={{ JSON.stringify({ ok: false, error: 'sin_acceso', mensaje: " + json.dumps(MSG_JSON, ensure_ascii=False) + " }) }}",
                                       "options": {"responseCode": 401}}}
        else:  # json_last
            neg_node = {"name": neg, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos_neg,
                        "parameters": {"jsCode": "// Sin acceso: no se ejecuta nada y se responde el motivo.\nreturn [{ json: { ok: false, error: 'sin_acceso', mensaje: "
                                       + json.dumps(MSG_JSON, ensure_ascii=False) + " } }];"}}
        ops.append({"type": "addNode", "node": neg_node})
        ops.append({"type": "addConnection", "source": n, "target": aut})
        ops.append({"type": "addConnection", "source": aut, "target": si})
        ops.append({"type": "addConnection", "source": si, "target": ent, "sourceIndex": 0})
        ops.append({"type": "addConnection", "source": si, "target": neg, "sourceIndex": 1})
        for t in w["targets"]:
            ops.append({"type": "addConnection", "source": ent, "target": t})
    # Las páginas servidas cargan pantalla.js, que agrega el pase a todo pedido que hagan a n8n.
    for nodo, campo in spec.get("html_nodes", {}).items():
        valor = ("={{ String($json." + campo + ").replace(/<head([^>]*)>/i, '<head$1><script src=\"" + PANTALLA_JS + "\"></script>') }}")
        ops.append({"type": "setNodeParameter", "nodeName": nodo, "path": "/responseBody", "value": valor})
    return ops


if __name__ == "__main__":
    spec = json.load(open(sys.argv[1]))
    print(json.dumps(ops_para(spec), ensure_ascii=False))
