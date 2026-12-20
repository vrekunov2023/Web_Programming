import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
@Component({
  selector: 'app-root', standalone: true, imports: [RouterOutlet, RouterLink],
  template: `
    <nav><a routerLink="/sensors">АВ <span>Акустична варта</span></a>
      <span class="tag">Angular · REST API · MongoDB</span></nav>
    <main><router-outlet /></main>
    <footer>Навчальний full-stack проєкт · Веб-програмування</footer>
  `,
  styles: [`
    nav { background:#17394f; color:#fff; display:flex; align-items:center;
      justify-content:space-between; gap:12px; padding:14px max(24px,calc((100% - 1152px)/2)); }
    nav a { font-weight:750; text-decoration:none; white-space:nowrap; }
    nav a span { margin-left:8px; font-weight:500; }
    .tag { color:#c3d6e4; font-size:12px; text-align:right; }
    footer { text-align:center; padding:22px; color:#62788a; font-size:12px; }
    @media(max-width:600px) { nav { padding:12px; } .tag { display:none; } }
  `]
})
export class AppComponent {}
