export type LessonStructureTask = {
  id: string;
  title: string;
  action: string;
  input: string;
  output: string;
};

export type LessonStructure = {
  timeBlocks: string[];
  tasks: LessonStructureTask[];
};

const TASK_ATTRIBUTES = ['id', 'title', 'action', 'input', 'output'] as const;

/** Read the authored lesson order once for navigation, previews, and HowTo metadata. */
export function getLessonStructure(source: string): LessonStructure {
  const timeBlocks = Array.from(
    source.matchAll(/<TimeBlock\b[^>]*\btitle="([^"]+)"/g),
    (match) => match[1],
  );
  const tasks: LessonStructureTask[] = [];

  for (const match of source.matchAll(/<LessonTask\b([^>]*)>/g)) {
    const attributes = new Map<string, string>();
    for (const attribute of match[1].matchAll(/\b(id|title|action|input|output)="([^"]*)"/g)) {
      attributes.set(attribute[1], attribute[2]);
    }
    if (!TASK_ATTRIBUTES.every((name) => attributes.has(name))) continue;
    tasks.push(Object.fromEntries(TASK_ATTRIBUTES.map((name) => [name, attributes.get(name)])) as LessonStructureTask);
  }

  return { timeBlocks, tasks };
}
