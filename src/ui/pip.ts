// Document Picture-in-Picture: a small always-on-top window with the mini
// view (Chrome and Edge). The component is mounted inside the new window's
// document; it shares the same Game object, so both views stay in sync.
//
// Browsers without the API fall back to the mini layout in the same tab
// (handled by the App).

interface DocumentPictureInPicture {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  window: Window | null;
}

function api(): DocumentPictureInPicture | undefined {
  return (window as unknown as { documentPictureInPicture?: DocumentPictureInPicture }).documentPictureInPicture;
}

export function pipSupported(): boolean {
  return api() !== undefined;
}

/** Copies the page's styles (and so the self-hosted fonts) into the PiP window. */
function copyStyles(target: Document): void {
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href) {
      const link = target.createElement('link');
      link.rel = 'stylesheet';
      link.href = sheet.href;
      target.head.append(link);
      continue;
    }
    try {
      const style = target.createElement('style');
      style.textContent = Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n');
      target.head.append(style);
    } catch {
      // Cross-origin sheet without href: nothing to copy.
    }
  }
}

export interface PipOptions {
  width: number;
  height: number;
  title: string;
  /** Mounts the UI into the PiP body; returns the unmount function. */
  mount: (target: HTMLElement, pipWindow: Window) => () => void;
  /** Called when the window closes (button, ×, or the main tab closing). */
  onclose: () => void;
}

export async function openPip({ width, height, title, mount, onclose }: PipOptions): Promise<Window | null> {
  const pip = api();
  if (!pip) return null;
  if (pip.window) {
    pip.window.focus();
    return pip.window;
  }
  const pipWindow = await pip.requestWindow({ width, height });
  const doc = pipWindow.document;
  doc.title = title;
  copyStyles(doc);
  doc.documentElement.style.height = '100%';
  doc.body.style.cssText = 'margin: 0; height: 100%;';
  const container = doc.createElement('div');
  container.style.height = '100%';
  doc.body.append(container);
  const unmount = mount(container, pipWindow);
  pipWindow.addEventListener(
    'pagehide',
    () => {
      unmount();
      onclose();
    },
    { once: true },
  );
  return pipWindow;
}
