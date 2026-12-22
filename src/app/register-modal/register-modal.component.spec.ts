import { RegisterModalComponent } from './register-modal.component';

describe('RegisterModalComponent', () => {
	const user = { name: 'Jan Nowak', email: 'jan@example.com', phone: '123456789', password: 'Haslo1234', confirm_password: 'Haslo1234' };

	it('creates an account from the form', async () => {
		const createUser = jasmine.createSpy('createUser').and.resolveTo();
		const component = new RegisterModalComponent({} as any, { createUser } as any);
		component.registerForm.setValue(user);
		expect(component.registerForm.valid).toBeTrue();
		await component.register();
		expect(createUser).toHaveBeenCalledOnceWith(user);
		expect(component.alertColor).toBe('success');
	});

	it('lets the user try again after a failure', async () => {
		spyOn(console, 'error');
		const component = new RegisterModalComponent({} as any, { createUser: () => Promise.reject(new Error('offline')) } as any);
		await component.register();
		expect(component.alertColor).toBe('warning');
		expect(component.inSubmission).toBeFalse();
	});
});
