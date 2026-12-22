import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { InputComponent } from './input/input.component';
import { provideEnvironmentNgxMask, NgxMaskDirective } from 'ngx-mask';
import { ModalComponent } from './modal/modal.component';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { AlertComponent } from './alert/alert.component';
import { TruncateTextModule } from './truncate-text/truncated-text.module';
import { EditableCellComponent } from './editable-cell/editable-cell.component';
import { ButtonModule } from 'primeng/button';
import { LoadErrorComponent } from './load-error/load-error.component';
import { SpinnerComponent } from './spinner/spinner.component';

@NgModule({
	declarations: [InputComponent, ModalComponent, AlertComponent, EditableCellComponent, SpinnerComponent, LoadErrorComponent],
	imports: [CommonModule, ReactiveFormsModule, FormsModule, NgxMaskDirective, ButtonModule, InputTextModule, TooltipModule, TruncateTextModule],
	exports: [InputComponent, ModalComponent, AlertComponent, EditableCellComponent, SpinnerComponent, LoadErrorComponent],
	providers: [provideEnvironmentNgxMask()],
})
export class SharedModule {}
