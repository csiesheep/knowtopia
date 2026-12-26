import { $ } from './dom.js';
import find from './find.js';

export default function home() {
  find();
  const unfold = $('[data-unfold]');
  unfold?.addEventListener('click', () => { $('[data-cards]').classList.remove('fold'); unfold.hidden = true; });
}
