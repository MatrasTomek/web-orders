import { NgModule } from '@angular/core';
import { RouteReuseStrategy, RouterModule, Routes } from '@angular/router';
import { StartPageComponent } from './pages/start-page/start-page.component';
import { OrdersPageComponent } from './pages/orders-page/orders-page.component';
import { LoginPageComponent } from './pages/login-page/login-page.component';
import { CustomersPageComponent } from './pages/customers-page/customers-page.component';
import { AboutComponent } from './pages/about/about.component';
import { AddOrderPageComponent } from './pages/add-order-page/add-order-page.component';
import { DocsPageComponent } from './pages/docs-page/docs-page.component';
import { ReportsPageComponent } from './pages/reports-page/reports-page.component';
import { SettingsPageComponent } from './pages/settings-page/settings-page.component';
import { AuthGuard } from './guards/auth.guard';
import { DocsModeGuard } from './guards/docs-mode.guard';
import { QueryReuseStrategy } from './utils/query-reuse-strategy';

const routes: Routes = [
	{
		path: '',
		component: StartPageComponent,
		canActivate: [DocsModeGuard],
	},
	{
		path: 'orders',
		component: OrdersPageComponent,
		canActivate: [AuthGuard],
	},
	{
		path: 'add-order',
		component: AddOrderPageComponent,
		canActivate: [AuthGuard],
		// The edited or copied order is passed in the query parameters.
		data: { recreateOnQueryChange: true },
	},
	{
		path: 'customers',
		component: CustomersPageComponent,
		canActivate: [AuthGuard],
	},
	{
		path: 'reports',
		component: ReportsPageComponent,
		canActivate: [AuthGuard],
	},
	{
		path: 'settings',
		component: SettingsPageComponent,
		canActivate: [AuthGuard],
	},

	{
		path: 'docs',
		component: DocsPageComponent,
	},
	{
		path: 'about',
		component: AboutComponent,
		canActivate: [DocsModeGuard],
	},
];

@NgModule({
	imports: [RouterModule.forRoot(routes)],
	exports: [RouterModule],
	providers: [{ provide: RouteReuseStrategy, useClass: QueryReuseStrategy }],
})
export class AppRoutingModule {}
