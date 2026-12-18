// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('BaseComponent universal HTML attributes, element adoption, and anchor support', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });

  it('supports generic htmlAttributes and live get/set/removeHtmlAttribute on any component', () => {
    const btnRef = UI.createButton('rectangle', {
      content: 'Save',
      htmlAttributes: {
        title: 'Save changes',
        tabindex: '2',
        'data-track': 'save-btn',
        hidden: false,
      },
      reference: false,
    });

    const el = btnRef.getElement();
    expect(el.getAttribute('title')).toBe('Save changes');
    expect(el.getAttribute('tabindex')).toBe('2');
    expect(el.getAttribute('data-track')).toBe('save-btn');
    expect(el.hasAttribute('hidden')).toBe(false);

    btnRef.setHtmlAttribute('data-state', 'ready').setHtmlAttribute('disabled', true);
    expect(btnRef.getHtmlAttribute('data-state')).toBe('ready');
    expect(el.hasAttribute('disabled')).toBe(true);

    btnRef.removeHtmlAttribute('data-state');
    expect(btnRef.getHtmlAttribute('data-state')).toBeNull();
  });

  it('supports universal href/target/rel and link chaining on existing components like Button and Card', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    const btnRef = UI.createButton('rectangle', {
      content: 'Docs',
      href: 'https://example.com/docs',
      target: '_blank',
      reference: false,
    });
    const btnEl = btnRef.getElement();
    expect(btnEl.tagName).toBe('BUTTON');
    expect(btnEl.querySelector('a')).toBeNull();
    expect(btnEl.getAttribute('data-href')).toBe('https://example.com/docs');
    expect(btnEl.getAttribute('data-rel')).toBe('noopener noreferrer');

    btnEl.click();
    expect(openSpy).toHaveBeenCalledWith(
      'https://example.com/docs',
      '_blank',
      'noopener,noreferrer'
    );

    btnRef.setHref('/updated').setTarget('_blank').setRel('nofollow');
    expect(btnRef.getHref()).toBe('/updated');
    expect(btnRef.getTarget()).toBe('_blank');
    expect(btnRef.getRel()).toBe('nofollow');

    const cardRef = UI.createCard('rectangle', {
      content: 'Clickable Card',
      href: 'https://example.com/card',
      linkTarget: '_blank',
      reference: false,
    });
    const cardEl = cardRef.getElement();
    expect(cardEl.getAttribute('role')).toBe('link');
    cardEl.click();
    expect(openSpy).toHaveBeenCalledWith(
      'https://example.com/card',
      '_blank',
      'noopener,noreferrer'
    );

    openSpy.mockRestore();
  });

  it('fails cleanly when element/target selector does not match any DOM node', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const missing = UI.createLink('default', { element: '#does-not-exist' });
    expect(missing).toBeNull();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe('Link & ShapedLink Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('creates a raw <a> element with full anchor attributes and link chaining', () => {
    const linkRef = UI.createLink('default', {
      href: 'https://example.com',
      target: '_blank',
      download: 'report.pdf',
      hreflang: 'en',
      type: 'application/pdf',
      underline: 'hover',
      content: 'Download Report',
    });

    expect(linkRef).not.toBeInstanceOf(HTMLElement);
    const el = linkRef.getElement();
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('href')).toBe('https://example.com');
    expect(el.getAttribute('target')).toBe('_blank');
    expect(el.getAttribute('rel')).toBe('noopener noreferrer');
    expect(el.getAttribute('download')).toBe('report.pdf');
    expect(el.getAttribute('hreflang')).toBe('en');
    expect(el.getAttribute('type')).toBe('application/pdf');
    expect(el.classList.contains('fw-link--underline-hover')).toBe(true);

    linkRef.setHref('https://example.org').setTarget('_self').setDownload('next.pdf');
    expect(linkRef.getHref()).toBe('https://example.org');
    expect(linkRef.getTarget()).toBe('_self');
    expect(linkRef.getDownload()).toBe('next.pdf');
  });

  it('adopts an existing <a> element without duplicating it in document.body', () => {
    const existing = document.createElement('a');
    existing.id = 'nav-home';
    existing.textContent = 'Home';
    const host = document.createElement('nav');
    host.appendChild(existing);
    document.body.appendChild(host);

    const linkRef = UI.createLink('default', {
      element: '#nav-home',
      href: '/home',
    });
    expect(linkRef.getElement()).toBe(existing);
    expect(existing.getAttribute('href')).toBe('/home');
    expect(existing.parentElement).toBe(host);
    expect(existing.textContent).toBe('Home');
  });

  it('renders ShapedLink with Shape surface, live setters, and reference: true DOM return', () => {
    const shapedRef = UI.createLink('pill', {
      href: '/pricing',
      content: 'View Pricing',
      fill: '#2563eb',
      stroke: { colors: '#93c5fd', widths: 2 },
    });
    const el = shapedRef.getElement();
    expect(el.tagName).toBe('A');
    expect(el.classList.contains('fw-link--pill')).toBe(true);

    shapedRef.setShape('hexagon');
    expect(el.classList.contains('fw-link--hexagon')).toBe(true);

    const domOnly = UI.createLink('rectangle', {
      href: '/about',
      content: 'About',
      reference: true,
    });
    expect(domOnly).toBeInstanceOf(HTMLElement);
    expect(domOnly.tagName).toBe('A');
  });
});

describe('Image & ShapedImage Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('creates a raw <img> element with standard HTML attributes and src/alt getters/setters', () => {
    const imgRef = UI.createImage('default', {
      src: 'https://example.com/a.png',
      alt: 'Sample image',
      loading: 'lazy',
      decoding: 'async',
      objectFit: 'contain',
      dimensions: { width: 200, height: 120 },
    });

    const el = imgRef.getElement();
    expect(el.tagName).toBe('IMG');
    expect(imgRef.getSrc()).toBe('https://example.com/a.png');
    expect(imgRef.getAlt()).toBe('Sample image');
    expect(el.getAttribute('loading')).toBe('lazy');
    expect(el.getAttribute('decoding')).toBe('async');
    expect(el.style.objectFit).toBe('contain');

    imgRef.setSrc('https://example.com/b.png').setAlt('Updated image');
    expect(imgRef.getSrc()).toBe('https://example.com/b.png');
    expect(imgRef.getAlt()).toBe('Updated image');
  });

  it('adopts an existing <img> element in place', () => {
    const existing = document.createElement('img');
    existing.className = 'hero-img';
    document.body.appendChild(existing);

    const imgRef = UI.createImage('default', {
      element: '.hero-img',
      src: '/hero.webp',
      alt: 'Hero',
    });
    expect(imgRef.getElement()).toBe(existing);
    expect(existing.getAttribute('src')).toBe('/hero.webp');
    expect(existing.getAttribute('alt')).toBe('Hero');
  });

  it('wraps <img> in ShapedImage with Shape surface and circular clipping', () => {
    const imgRef = UI.createImage('circle', {
      src: '/avatar.png',
      alt: 'Avatar',
      dimensions: { width: 80, height: 80 },
      stroke: { colors: '#38bdf8', widths: 3 },
    });

    const hostEl = imgRef.getElement();
    expect(hostEl.tagName).toBe('SPAN');
    expect(hostEl.classList.contains('fw-image--circle')).toBe(true);
    const imgEl = imgRef.getImageElement();
    expect(imgEl.tagName).toBe('IMG');
    expect(imgEl.style.borderRadius).toBe('50%');

    imgRef.setSrc('/avatar-2.png');
    expect(imgEl.getAttribute('src')).toBe('/avatar-2.png');
  });
});

describe('List & ShapedList Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('creates raw <ul> and <ol> lists and supports Table-style array mutations', () => {
    const ulRef = UI.createList('unordered', {
      items: ['Alpha', 'Beta'],
    });
    const ulEl = ulRef.getElement();
    expect(ulEl.tagName).toBe('UL');
    expect(ulRef.getItemCount()).toBe(2);

    expect(ulRef.appendItem('Gamma')).toBe(2);
    expect(ulRef.prependItem('Zero')).toBe(0);
    expect(ulRef.insertItem(2, 'Middle')).toBe(2);
    expect(ulRef.getItems()).toEqual(['Zero', 'Alpha', 'Middle', 'Beta', 'Gamma']);

    expect(ulRef.popItem()).toBe('Gamma');
    expect(ulRef.shiftItem()).toBe('Zero');
    expect(ulRef.deleteItem(1)).toBe(true);
    expect(ulRef.setItem(1, 'Beta-2')).toBe(true);
    expect(ulRef.getItems()).toEqual(['Alpha', 'Beta-2']);
    expect(ulRef.getItemElement(1).textContent).toBe('Beta-2');

    ulRef.clear();
    expect(ulRef.getItemCount()).toBe(0);

    const olRef = UI.createList('ordered', {
      type: 'A',
      start: 3,
      reversed: true,
      items: ['First', 'Second'],
    });
    const olEl = olRef.getElement();
    expect(olEl.tagName).toBe('OL');
    expect(olEl.getAttribute('type')).toBe('A');
    expect(olEl.getAttribute('start')).toBe('3');
    expect(olEl.hasAttribute('reversed')).toBe(true);
  });

  it('adopts an existing <ul>/<ol> element and preserves its items', () => {
    const existing = document.createElement('ul');
    existing.id = 'todo-list';
    existing.innerHTML = '<li>Task 1</li><li>Task 2</li>';
    document.body.appendChild(existing);

    const listRef = UI.createList('unordered', { element: '#todo-list' });
    expect(listRef.getElement()).toBe(existing);
    expect(listRef.getItems()).toEqual(['Task 1', 'Task 2']);
    listRef.appendItem('Task 3');
    expect(existing.querySelectorAll('li').length).toBe(3);
  });

  it('supports declarative component items, per-item links/shapes, and ShapedList boundary scaling', () => {
    const listRef = UI.createList('rectangle', {
      dimensions: { width: 320, height: 220 },
      fill: '#0f172a',
      stroke: { colors: '#38bdf8', widths: 2 },
      fitToContainer: true,
      items: [
        'Plain text item',
        { component: 'button', variant: 'rectangle', content: 'Action' },
        { component: 'link', variant: 'default', href: '/docs', content: 'Docs' },
        { content: 'Linked item', href: '/item' },
      ],
    });

    const hostEl = listRef.getElement();
    expect(hostEl.tagName).toBe('DIV');
    expect(hostEl.classList.contains('fw-list--rectangle')).toBe(true);

    const ulEl = listRef.getListElement();
    expect(ulEl.tagName).toBe('UL');
    const lis = ulEl.querySelectorAll('li');
    expect(lis.length).toBe(4);
    expect(lis[1].querySelector('button')?.textContent).toContain('Action');
    expect(lis[2].querySelector('a')?.getAttribute('href')).toBe('/docs');
    expect(lis[3].querySelector('a')?.getAttribute('href')).toBe('/item');

    listRef.setShape('pill');
    expect(hostEl.classList.contains('fw-list--pill')).toBe(true);

    listRef.destroy();
  });
});
