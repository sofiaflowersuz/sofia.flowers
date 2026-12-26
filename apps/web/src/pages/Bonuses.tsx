import { GAME_POINTS_CAP, GAME_REWARD, SOCIAL_NETWORKS, SOCIAL_REWARD, type SocialNetwork } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { Check, ExternalLink, Gamepad2, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { api, queryClient, useBonuses, useSession } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { SHOP } from '../lib/shop';
import { createStore } from '../lib/store';
import { Game } from './Game';

/** Networks whose page was opened from here. Kept, because a phone may reload the tab after the app closes. */
const opened = createStore<SocialNetwork[]>('sofia.opened', [], (saved) =>
  SOCIAL_NETWORKS.filter((network) => Array.isArray(saved) && saved.includes(network)));

const InstagramIcon = () => (
  <svg className="lucide" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" /><circle cx="12" cy="12" r="4.3" /><path d="M17.3 6.7h.01" />
  </svg>
);

export default function BonusPage() {
  const { t, points } = useI18n();
  const user = useSession().data?.user ?? null;
  return (
    <div className="wrap page bonus-page">
      <div className="page-head">
        <h1>{t.bonus.title}</h1>
        <p>{t.bonus.lead}</p>
        {!user && <p className="game-guest">{t.bonus.guest} <Link to="/kabinet">{t.cart.signIn}</Link></p>}
      </div>
      <ul className="bonuses">
        <Bonus icon={<Gamepad2 aria-hidden="true" />} reward={points(GAME_REWARD)} title={t.bonus.game} text={t.bonus.gameText}>
          {user && <p className="game-earned">{t.game.earned}: <strong>{points(user.gamePoints)}</strong> / {points(GAME_POINTS_CAP)}</p>}
          <button type="button" className="button" onClick={() => document.getElementById('oyin')?.scrollIntoView()}>{t.bonus.play}</button>
        </Bonus>
        {SOCIAL_NETWORKS.map((network) => <Social key={network} network={network} signedIn={user !== null} />)}
      </ul>
      <Game />
    </div>
  );
}

function Bonus({ icon, reward, title, text, children }: { icon: ReactNode; reward: string; title: string; text: string; children: ReactNode }) {
  return (
    <li className="bonus">
      <p className="bonus-top"><span className="bonus-icon">{icon}</span><strong>+{reward}</strong></p>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="bonus-end">{children}</div>
    </li>
  );
}

function Social({ network, signedIn }: { network: SocialNetwork; signedIn: boolean }) {
  const { t, points, error } = useI18n();
  const taken = useBonuses(signedIn).data?.taken.includes(network) ?? false;
  const visited = opened.use().includes(network);
  const take = useMutation({
    mutationFn: () => api.takeBonus(network),
    // Also after an error: the bonus may have been taken in another tab.
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['mine'] }),
      queryClient.invalidateQueries({ queryKey: ['session'] }),
    ]),
  });
  const ready = signedIn && visited && !taken;
  return (
    <Bonus icon={network === 'instagram' ? <InstagramIcon /> : <Send aria-hidden="true" />} reward={points(SOCIAL_REWARD)} title={t.bonus[network]} text={t.bonus.socialText}>
      <p className="bonus-taken" role="status">{taken && <><Check aria-hidden="true" />{t.bonus.taken}</>}</p>
      {ready && (
        <button type="button" className="button" disabled={take.isPending} onClick={() => take.mutate()}>{t.bonus.take}</button>
      )}
      <a
        className={ready || taken ? 'button secondary' : 'button'}
        href={SHOP[network]}
        target="_blank"
        rel="noreferrer"
        onClick={() => opened.set([...opened.get().filter((n) => n !== network), network])}
      >
        {t.bonus.open[network]}<ExternalLink aria-hidden="true" /><span className="sr-only"> ({t.common.newTab})</span>
      </a>
      {take.isError && !taken && <p className="form-error" role="alert">{error(take.error)}</p>}
    </Bonus>
  );
}
