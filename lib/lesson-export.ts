import type { Lesson, LessonInput } from "./lesson";
import type { Dict } from "./i18n";
import { pictureUrl } from "./png";
import { tierOf } from "./sheet";
import { FIGURE, layoutFigure, PAPER, WOOD } from "./slides/figure";
import { backdropPng, INK, PALETTES, roleOf } from "./slides/worlds";

export function gradeName(t: Dict, grade: string) {
  return grade === "K" ? t.lesson.kindergarten : t.lesson.gradeOption(grade);
}

export function lessonToText(lesson: Lesson, input: LessonInput, t: Dict): string {
  const l = t.lesson;
  const meta = [gradeName(t, input.grade), input.subject, l.minutes(input.duration)].filter(Boolean).join(", ");
  return [
    lesson.title,
    meta,
    "",
    l.objectives,
    ...lesson.objectives.map((o) => `- ${o}`),
    "",
    ...(lesson.curriculum ? [`${l.curriculum}: ${lesson.curriculum.unit}`, ...lesson.curriculum.outcomes.map((o) => `- ${o}`), ""] : []),
    l.concepts,
    ...lesson.keyConcepts.map((c) => `- ${c.term}: ${c.meaning}`),
    "",
    l.flow,
    ...lesson.flow.map((f) => `- ${f.phase} (${l.minutes(f.minutes)}): ${f.activity}`),
    "",
    `${l.slides} (${l.concept}: ${lesson.concept.idea})`,
    ...lesson.slides.flatMap((s, i) => [
      `${l.slideN(i + 1)}: ${s.title}`,
      ...s.bullets.map((b) => `- ${b}`),
      ...(s.figure ? [`${l.figure}: ${s.figure.items.map((x) => (x.note ? `${x.label} (${x.note})` : x.label)).join(", ")}`] : []),
      `${l.sparks[s.spark.kind]}: ${s.spark.text}`,
      `${l.visual}: ${s.visual}`,
      "",
    ]),
    l.questions,
    ...lesson.questions.map((q, i) => `${i + 1}. ${q}`),
  ].join("\n");
}

function fileName(title: string) {
  return (title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "ders") + ".pptx";
}

const hex = (color: string) => color.slice(1);

/**
 * Dosya tarayıcıda oluşturulur, sunucuya bir şey gönderilmez.
 * Arka plan resimdir; bütün yazılar ve şemalar PowerPoint'in kendi nesneleridir, orada da düzenlenir.
 */
export async function downloadPptx(lesson: Lesson, grade: string, t: Dict) {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const l = t.lesson;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 inç
  pptx.title = lesson.title;
  // Her bilgisayarda bulunan yazı tipleri: bizimkiler öğretmenin bilgisayarında kurulu olmaz.
  const young = tierOf(grade) === "ilk";
  const body = young ? "Trebuchet MS" : "Calibri";
  const head = young ? "Trebuchet MS" : "Georgia";
  const { world } = lesson.concept;
  const c = PALETTES[world];
  const images = { cover: await backdropPng(world, "cover"), inner: await backdropPng(world, "inner"), end: await backdropPng(world, "end") };
  const names = new Set(lesson.slides.flatMap((s, i) => (s.figure && roleOf(i) !== "cover" ? layoutFigure(s.figure, c).pictures.map((p) => p.name) : [])));
  const prints = new Map(await Promise.all([...names].map(async (name) => [name, await pictureUrl(name)] as const)));

  lesson.slides.forEach((s, i) => {
    const role = roleOf(i);
    const cover = role === "cover";
    const filled = role !== "inner";
    const ink = filled ? "FFFFFF" : hex(INK);
    const figure = cover ? null : s.figure;
    const slide = pptx.addSlide();
    slide.background = { data: images[role] };

    slide.addText(s.title, {
      x: 0.8, y: cover ? 0.75 : 0.35, w: cover ? 7 : 11.7, h: cover ? 2.5 : 1.05, fontFace: head, fontSize: cover ? 44 : 32, bold: true,
      color: filled ? "FFFFFF" : hex(c.main), valign: cover ? "bottom" : "middle", fit: "shrink", margin: 0,
    });
    slide.addText(
      s.bullets.map((b) => ({ text: b, options: { bullet: { indent: 20 }, breakLine: true, paraSpaceAfter: 16 } })),
      { x: 0.8, y: cover ? 3.5 : figure ? FIGURE.y : 2, w: cover ? 6.4 : figure ? 4.2 : 10.2, h: cover ? 2 : 3.7, fontFace: body, fontSize: cover ? 22 : figure ? 24 : 26, color: ink, valign: figure ? "middle" : "top", fit: "shrink", margin: 0 },
    );

    if (figure) {
      const at = FIGURE;
      const { nodes, edges, pictures, stroke } = layoutFigure(figure, c);
      const print = () => pictures.forEach((p) => slide.addImage({ data: prints.get(p.name)!, x: at.x + p.x, y: at.y + p.y, w: p.w, h: p.h, altText: figure.kind === "chart" ? l.figure : "" }));
      slide.addShape("rect", { x: at.x, y: at.y, w: at.w, h: at.h, fill: { color: hex(PAPER) }, line: { color: hex(INK), width: 1.5 } });
      if (figure.kind === "chart") print();
      for (const y of [at.y - WOOD.h, at.y + at.h]) slide.addShape("roundRect", { x: at.x - WOOD.out, y, w: at.w + WOOD.out * 2, h: WOOD.h, rectRadius: 0.03, fill: { color: hex(WOOD.color) }, line: { color: hex(WOOD.light), width: 1 } });
      for (const e of edges)
        slide.addShape("line", {
          x: at.x + Math.min(e.x1, e.x2), y: at.y + Math.min(e.y1, e.y2), w: Math.abs(e.x2 - e.x1), h: Math.abs(e.y2 - e.y1),
          flipH: e.x2 < e.x1, flipV: e.y2 < e.y1, line: { color: hex(stroke), width: figure.kind === "chart" ? 1.5 : 3, endArrowType: e.arrow ? "triangle" : "none" },
        });
      for (const n of nodes) {
        const item = n.item === undefined ? null : figure.items[n.item];
        const note = n.note && item?.note;
        slide.addText(
          [
            { text: item?.label ?? n.text ?? "", options: { bold: true, fontSize: n.size, breakLine: !!note } },
            ...(note ? [{ text: note, options: { fontSize: n.noteSize } }] : []),
          ],
          {
            shape: n.shape === "circle" ? "ellipse" : n.shape === "round" ? "roundRect" : "rect", ...(n.shape === "round" ? { rectRadius: 0.03 } : {}), line: n.shape === "none" ? undefined : { color: hex(INK), width: n.shape === "tag" ? 1 : 1.75 },
            x: at.x + n.x, y: at.y + n.y, w: n.w, h: n.h, fontFace: body, color: hex(n.color), fill: n.fill ? { color: hex(n.fill) } : undefined,
            align: n.align, valign: "middle", margin: n.shape === "tag" ? 0 : 4, fit: "shrink",
          },
        );
      }
      if (figure.kind !== "chart") print();
    }

    slide.addText(
      [
        { text: l.sparks[s.spark.kind], options: { bold: true, breakLine: true, fontSize: 16 } },
        { text: s.spark.text, options: { fontSize: 20 } },
      ],
      {
        shape: "roundRect", rectRadius: 0.03, x: 0.8, y: 5.8, w: cover ? 6.6 : 9.5, h: 1.15, fontFace: body, align: "left", valign: "middle", margin: [14, 14, 4, 4], fit: "shrink",
        color: filled ? hex(INK) : "FFFFFF", fill: { color: hex(filled ? c.pop : c.main) },
      },
    );

    // Öğretmene ait olanlar slaytta değil, konuşmacı notlarında durur.
    const notes = [`${l.visual}: ${s.visual}`];
    if (cover)
      notes.push("", `${l.concept}: ${lesson.concept.idea}`, "", l.objectives, ...lesson.objectives.map((o) => `- ${o}`), ...(lesson.curriculum ? ["", `${l.curriculum}: ${lesson.curriculum.unit}`, ...lesson.curriculum.outcomes.map((o) => `- ${o}`)] : []), "", l.flow, ...lesson.flow.map((f) => `- ${f.phase} (${l.minutes(f.minutes)}): ${f.activity}`));
    if (role === "end") notes.push("", l.questions, ...lesson.questions.map((q, n) => `${n + 1}. ${q}`));
    slide.addNotes(notes.join("\n"));
  });

  await pptx.writeFile({ fileName: fileName(lesson.title) });
}
