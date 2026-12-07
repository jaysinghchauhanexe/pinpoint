const TEST_ATTRS = ['data-testid', 'data-test', 'data-cy'] as const;

function escapeCssIdent(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/([^\w-])/g, '\\$1');
}

function isUnique(selector: string, root: Document): boolean {
  try {
    return root.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

/**
 * Generate a stable, concise CSS selector that uniquely identifies `el`
 * within `el.ownerDocument`.
 */
export function generateSelector(el: Element): string {
  const doc = el.ownerDocument;
  const tag = el.tagName.toLowerCase();

  // 1. Test IDs
  for (const attr of TEST_ATTRS) {
    const val = el.getAttribute(attr);
    if (val) {
      const sel = `[${attr}="${val.replace(/"/g, '\\"')}"]`;
      if (isUnique(sel, doc)) return sel;
    }
  }

  // 2. Unique ID
  if (el.id) {
    const sel = `#${escapeCssIdent(el.id)}`;
    if (isUnique(sel, doc)) return sel;
  }

  // 3. ARIA label or role
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) {
    const sel = `${tag}[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`;
    if (isUnique(sel, doc)) return sel;
  }

  const role = el.getAttribute('role');
  if (role) {
    const sel = `${tag}[role="${role.replace(/"/g, '\\"')}"]`;
    if (isUnique(sel, doc)) return sel;
  }

  // 4. Short unique CSS path walking up from el
  const parts: string[] = [];
  let curr: Element | null = el;

  while (curr && curr.nodeType === Node.ELEMENT_NODE && curr !== doc.documentElement) {
    const currTag = curr.tagName.toLowerCase();

    if (curr.id) {
      parts.unshift(`#${escapeCssIdent(curr.id)}`);
      const candidate = parts.join(' > ');
      if (isUnique(candidate, doc)) return candidate;
    }

    let part = currTag;
    const classes = Array.from(curr.classList)
      .filter((c) => c && !c.startsWith('pinpoint-'))
      .slice(0, 2);

    if (classes.length > 0) {
      part += classes.map((c) => `.${escapeCssIdent(c)}`).join('');
    }

    // Check if adding nth-of-type is needed among siblings
    const parent = curr.parentElement;
    if (parent) {
      const sameTagSiblings = Array.from(parent.children).filter(
        (child) => child.tagName === curr!.tagName
      );
      if (sameTagSiblings.length > 1) {
        const testParts = [part, ...parts];
        if (!isUnique(testParts.join(' > '), doc)) {
          const idx = sameTagSiblings.indexOf(curr) + 1;
          part += `:nth-of-type(${idx})`;
        }
      }
    }

    parts.unshift(part);
    const candidate = parts.join(' > ');
    if (isUnique(candidate, doc)) return candidate;

    curr = curr.parentElement;
  }

  return parts.join(' > ') || tag;
}
