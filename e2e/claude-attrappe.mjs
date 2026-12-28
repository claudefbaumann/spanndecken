// Ersetzt in den Browsertests die Claude API: prüft die Anfrage und antwortet mit festen Werten.
import { createServer } from "node:http";

const estimate = {
  usable: true, problem: null, shape: "l", width_cm: 620, depth_cm: 480, cut_width_cm: 200, cut_depth_cm: 180, points_cm: [],
  height_cm: 262, uncertainty_percent: 12, reasoning: "Die Türbreite dient als Massstab.",
  lamps: [{ code: "lampe-klein", count: 3 }, { code: "gibt-es-nicht", count: 9 }], tips: ["Ein Foto aus der Ecke beim Fenster."],
};
const unusable = { ...estimate, usable: false, problem: "Das Referenzmass ist auf keinem Foto zu sehen.", lamps: [] };

createServer(async (request, response) => {
  if (request.method === "GET") return response.end("bereit");
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = JSON.parse(raw);
  const content = body.messages[0].content;
  const images = content.filter((block) => block.type === "image" && block.source.media_type === "image/jpeg");
  const { referenzmasse } = JSON.parse(content.at(-1).text);
  const valid = images.length > 0 && referenzmasse[0].lengthCm > 0 && body.output_config.format.type === "json_schema";
  response.writeHead(valid ? 200 : 400, { "content-type": "application/json" });
  if (!valid) return response.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "Attrappe: Anfrage unvollständig" } }));
  response.end(JSON.stringify({
    id: "msg_test", type: "message", role: "assistant", model: body.model, stop_reason: "end_turn", stop_sequence: null,
    content: [{ type: "text", text: JSON.stringify(referenzmasse[0].label === "Fehlt" ? unusable : estimate) }],
    usage: { input_tokens: 1, output_tokens: 1 },
  }));
}).listen(4010, "127.0.0.1");
