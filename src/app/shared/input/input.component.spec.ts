import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { SharedModule } from '../shared.module';
import { InputComponent } from './input.component';

describe('InputComponent', () => {
	it('explains what is wrong, but only after the field was edited', () => {
		TestBed.configureTestingModule({ imports: [SharedModule] });
		const fixture = TestBed.createComponent(InputComponent);
		const control = new FormControl('', [Validators.required]);
		fixture.componentInstance.control = control;
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('.form-warning')).toBeNull();

		control.markAsTouched();
		control.markAsDirty();
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('.form-warning').textContent).toContain('Pole jest wymagane');
	});
});
