import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy } from '@angular/router';

/**
 * By default Angular keeps the open page when only the query parameters change. A route with `data: { recreateOnQueryChange: true }`
 * gets a new page instead, so a form filled from the address never mixes the data of two records.
 */
@Injectable()
export class QueryReuseStrategy extends BaseRouteReuseStrategy {
	override shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean {
		return super.shouldReuseRoute(future, current) && !(future.routeConfig?.data?.['recreateOnQueryChange'] && queryChanged(future, current));
	}
}

function queryChanged({ queryParams: a }: ActivatedRouteSnapshot, { queryParams: b }: ActivatedRouteSnapshot): boolean {
	return [...Object.keys(a), ...Object.keys(b)].some((key) => String(a[key]) !== String(b[key]));
}
