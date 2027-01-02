import notes from 'virtual:notes';
import { noteSections } from '../config/sections.mjs';
import { createContentIndex } from '../content/search';

const collator = new Intl.Collator('en');
const sortedNotes = [...notes].sort((a, b) => collator.compare(a.title, b.title));
export const noteTopics = noteSections.collect(notes);
export const labels = new Map(noteTopics.map((topic) => [topic.id, topic.label]));
const groupOf = (note: (typeof notes)[number]) => note.section;
export const noteIndex = createContentIndex(sortedNotes, groupOf, labels);
