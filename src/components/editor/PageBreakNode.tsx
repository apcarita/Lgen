/**
 * PageBreakNode - Custom Lexical node that renders as a visual page gap
 * This creates an actual gap in the editor that cursor skips over
 */

import {
  DecoratorNode,
  LexicalNode,
  NodeKey,
  SerializedLexicalNode,
  Spread,
  DOMExportOutput,
  LexicalEditor,
} from 'lexical';

export type SerializedPageBreakNode = Spread<
  { type: 'page-break'; version: 1 },
  SerializedLexicalNode
>;

export class PageBreakNode extends DecoratorNode<JSX.Element> {
  static getType(): string {
    return 'page-break';
  }

  static clone(node: PageBreakNode): PageBreakNode {
    return new PageBreakNode(node.__key);
  }

  static importJSON(_serializedNode: SerializedPageBreakNode): PageBreakNode {
    return $createPageBreakNode();
  }

  static importDOM(): null {
    return null;
  }

  constructor(key?: NodeKey) {
    super(key);
  }

  exportJSON(): SerializedPageBreakNode {
    return {
      type: 'page-break',
      version: 1,
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('div');
    element.className = 'page-break-export';
    element.setAttribute('data-page-break', 'true');
    return { element };
  }

  createDOM(): HTMLElement {
    const div = document.createElement('div');
    div.className = 'page-break-node';
    div.setAttribute('contenteditable', 'false');
    return div;
  }

  updateDOM(): false {
    return false;
  }

  decorate(_editor: LexicalEditor): JSX.Element {
    return (
      <div className="page-break-inner" contentEditable={false}>
        <div className="page-break-line" />
      </div>
    );
  }

  // Don't allow selection inside this node
  isIsolated(): boolean {
    return true;
  }

  isInline(): boolean {
    return false;
  }

  // Cursor should skip this node
  isKeyboardSelectable(): boolean {
    return false;
  }
}

export function $createPageBreakNode(): PageBreakNode {
  return new PageBreakNode();
}

export function $isPageBreakNode(
  node: LexicalNode | null | undefined
): node is PageBreakNode {
  return node instanceof PageBreakNode;
}
