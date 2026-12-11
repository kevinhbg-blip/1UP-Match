export default function PartnerPlaceholder({placement,title='Unsere Clubpartner'}:{placement:string;title?:string}){
 return <aside className="partner-placement" data-ad-slot={placement} aria-label={'Werbeplatz · '+title}><div className="partner-placement-copy"><span className="partner-placement-label">ANZEIGE · CLUBPARTNER</span><strong>{title}</strong><p>Gemeinsam für den Club. Platz für starke Partner.</p></div><div className="partner-placement-logo" aria-hidden="true"><span>Ihr Logo</span><small>Partnerfläche</small></div></aside>;
}
