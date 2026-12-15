import { RenderMode, ServerRoute } from '@angular/ssr';
export const serverRoutes:ServerRoute[]=[
 {path:'recuperar',renderMode:RenderMode.Client},
 {path:'sucesso-compra',renderMode:RenderMode.Client},
 {path:'produtos',renderMode:RenderMode.Client},
 {path:'area-tutor',renderMode:RenderMode.Client},
 {path:'funcionario',renderMode:RenderMode.Client},
 {path:'servicos',renderMode:RenderMode.Client},
 {path:'login',renderMode:RenderMode.Client},
 {path:'**',renderMode:RenderMode.Prerender}
];
