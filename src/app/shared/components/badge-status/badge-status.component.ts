import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';
import { TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_BADGE } from '../../models/models';

@Component({
  selector: 'app-badge-status',
  standalone: true,
  imports: [NgClass],
  templateUrl: './badge-status.component.html',
  styleUrl: './badge-status.component.css'
})
export class BadgeStatusComponent {
  label = '';
  badgeClass = '';

  @Input() set status(value: TaskStatus) {
    this.label = TASK_STATUS_LABELS[value] ?? value;
    this.badgeClass = TASK_STATUS_BADGE[value] ?? '';
  }
}
