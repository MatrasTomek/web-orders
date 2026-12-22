import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
	it('logs in with the entered data', async () => {
		const signInWithEmailAndPassword = jasmine.createSpy('signIn').and.resolveTo({});
		const component = new LoginPageComponent({ signInWithEmailAndPassword } as any);
		component.credentials = { email: 'jan@example.com', password: 'haslo' };
		await component.login();
		expect(signInWithEmailAndPassword).toHaveBeenCalledOnceWith('jan@example.com', 'haslo');
	});

	it('lets the user correct a wrong password', async () => {
		spyOn(console, 'error');
		const component = new LoginPageComponent({ signInWithEmailAndPassword: () => Promise.reject(new Error('wrong')) } as any);
		await component.login();
		expect(component.alertMsg).toBe('Błędny login lub hasło.');
		expect(component.inSubmission).toBeFalse();
	});
});
