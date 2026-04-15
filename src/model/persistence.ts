import type { DocumentModel, SlideNode } from "./types";
import { SCHEMA_VERSION } from "./types";
import { migrateLegacyV1ToV2 } from "./migrateV1";
import type { LegacyDeckV1 } from "./legacyV1";
import { createInitialDocument } from "./factory";

const STORAGE_KEY = "mtny.presentation.v2";

export function loadDocument(): DocumentModel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDocument();
    const parsed = JSON.parse(raw) as unknown;
    if (
      parsed &&
      typeof parsed === "object" &&
      "schemaVersion" in parsed &&
      (parsed as { schemaVersion: number }).schemaVersion === SCHEMA_VERSION
    ) {
      return parsed as DocumentModel;
    }
    if (parsed && typeof parsed === "object" && "items" in parsed) {
      return migrateLegacyV1ToV2(parsed as LegacyDeckV1);
    }
  } catch {
    /* ignore */
  }
  return createInitialDocument();
}

function stripFrames(doc: DocumentModel): DocumentModel {
  return {
    ...doc,
    slides: doc.slides.map((s) => ({
      ...s,
      nodes: Object.fromEntries(
        Object.entries(s.nodes).map(([id, n]) => {
          const node = n as SlideNode & { frame?: unknown };
          // Persist pinnedFrame (authoring); omit computed layout frame only.
          const { frame: _f, ...rest } = node;
          return [id, rest as SlideNode];
        }),
      ),
    })),
  };
}

export function saveDocument(doc: DocumentModel): void {
  try {
    const toStore = stripFrames({
      ...doc,
      presentation: {
        ...doc.presentation,
        updatedAt: new Date().toISOString(),
      },
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    /* quota */
  }
}
