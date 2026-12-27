import type { ReactNode } from 'react';

/** 每章顶部说明块：「本章要点 + 对应讲义」，与 Vue 版同名同场景对照学习。 */
export function ChapterIntro({
  title, points, lecture, children,
}: {
  title: string;
  points: string[];
  lecture: string;
  children?: ReactNode;
}) {
  return (
    <section className="chapter-intro">
      <h1>{title}</h1>
      <p className="lecture">对应讲义：{lecture}</p>
      <ul>
        {points.map((p) => <li key={p}>{p}</li>)}
      </ul>
      {children}
    </section>
  );
}
