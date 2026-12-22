import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router, RouteReuseStrategy } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { QueryReuseStrategy } from './query-reuse-strategy';

let created: string[];

@Component({ template: '' })
class FormPageComponent {
	constructor() {
		created.push('form');
	}
}

@Component({ template: '' })
class ListPageComponent {
	constructor() {
		created.push('list');
	}
}

@Component({ template: '<router-outlet></router-outlet>' })
class HostComponent {}

describe('QueryReuseStrategy', () => {
	it('opens a new page for other query parameters, only where the route asks for it', fakeAsync(() => {
		created = [];
		TestBed.configureTestingModule({
			declarations: [HostComponent, FormPageComponent, ListPageComponent],
			imports: [
				RouterTestingModule.withRoutes([
					{ path: 'form', component: FormPageComponent, data: { recreateOnQueryChange: true } },
					{ path: 'list', component: ListPageComponent },
				]),
			],
			providers: [{ provide: RouteReuseStrategy, useClass: QueryReuseStrategy }],
		});
		TestBed.createComponent(HostComponent).detectChanges();
		const router = TestBed.inject(Router);
		const open = (url: string) => {
			created = [];
			router.navigateByUrl(url);
			tick();
			return created;
		};

		expect(open('/form?id=1')).toEqual(['form']);
		expect(open('/form')).toEqual(['form']);
		expect(open('/form')).toEqual([]);
		expect(open('/form?id=2')).toEqual(['form']);
		expect(open('/form?id=2#top')).toEqual([]);
		expect(open('/list?page=1')).toEqual(['list']);
		expect(open('/list?page=2')).toEqual([]);
	}));
});
