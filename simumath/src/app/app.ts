import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChatAssistant } from './shared/ai/chat-assistant/chat-assistant';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ChatAssistant],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('simumath');
}
