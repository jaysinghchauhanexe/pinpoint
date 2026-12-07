export interface SourceLocation {
  file?: string;
  line?: number;
  componentName?: string;
  componentChain?: string[];
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ParentContext {
  tag: string;
  classes: string[];
  siblingCount: number;
  indexAmongSiblings: number;
}

export interface ElementContext {
  selector: string;
  tag: string;
  classes: string[];
  attributes: Record<string, string>;
  text: string;
  outerHtml: string;
  styles: Record<string, string>;
  boundingBox: BoundingBox;
  viewport: { width: number; height: number };
  pagePath: string;
  pageTitle: string;
  parent?: ParentContext;
  source?: SourceLocation;
}

export interface SelectedElementEntry {
  id: string;
  /** Live DOM element reference (undefined if restored from session and not yet found) */
  element?: HTMLElement;
  context: ElementContext;
  /** True if restored from session storage and selector could not be found in DOM */
  missing?: boolean;
}

export interface PinpointChange {
  id: string;
  number: number;
  comment: string;
  elements: SelectedElementEntry[];
  createdAt: number;
}
