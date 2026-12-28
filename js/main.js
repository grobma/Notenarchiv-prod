// Start: Anmeldung prüfen und zuletzt verbundenes Archiv öffnen. Muss als letzte Datei geladen werden.
// Im Anmeldefenster (reAuth) nichts starten: Das Hauptfenster liest dort die Antwort von Microsoft und schliesst es.
// access_denied: Auf der Microsoft-Seite mit den Berechtigungen wurde abgelehnt oder abgebrochen (selten auch eine Störung bei Microsoft).
// Mit AADSTS-Nummer (Firmen- und Schulkonten) nur 65004 = selbst abgelehnt; andere Nummern haben andere Gründe und bleiben im Wortlaut.
const anmFehler=e=>{const m=String(e&&e.message||e);return e&&e.errorCode==='access_denied'&&(!/AADSTS\d/.test(m)||/AADSTS65004/.test(m))
 ?'<b>Die Anmeldung wurde nicht abgeschlossen, weil Microsoft keine Zustimmung erhalten hat.</b> Bitte nochmals anmelden und auf der Seite mit den Berechtigungen «Ja» oder «Akzeptieren» wählen. Die App braucht den Zugriff auf OneDrive, um das Archiv zu öffnen und zu speichern.'
 :'Anmeldefehler: '+esc(m)};
(async()=>{if(window.opener&&/^msal\./.test(window.name))return;if(typeof msal==='undefined')return gate('Die Anmeldebibliothek konnte nicht geladen werden. Bitte Internetverbindung prüfen.');
 try{msalApp=new msal.PublicClientApplication({auth:{clientId:CFG.clientId,authority:CFG.authority,redirectUri:location.origin+location.pathname.replace(/index\.html$/,'')},cache:{cacheLocation:'localStorage'}});const r=await msalApp.handleRedirectPromise();acct=(r&&r.account)||msalApp.getAllAccounts()[0];if(!acct)return gate();const loc=localStorage.getItem(LOCK)||'',inv=await invStart(loc);if(inv)return linkTo(inv,1);if(loc)return linkTo(loc);gate()}catch(e){gate(anmFehler(e))}})();
