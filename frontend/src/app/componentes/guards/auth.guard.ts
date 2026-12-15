import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
export const authGuard:CanActivateFn=(_,state)=>{
 const auth=inject(AuthService),router=inject(Router);
 return auth.isAuthenticated?true:router.createUrlTree(['/login'],{queryParams:{returnUrl:state.url}});
};
export const staffGuard:CanActivateFn=()=>{
 const auth=inject(AuthService),router=inject(Router);
 return auth.isAdmin?true:router.createUrlTree(['/area-tutor']);
};
