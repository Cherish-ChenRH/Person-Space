// Only follow an old bookmark when the original has been withdrawn.
const replacements=new Map([
 ['160ab7ba-006f-466c-9239-b72fc934c641','5d756970-9afc-4aa1-aebb-e06e825bccfe'],
 ['92ada21e-557f-4895-920b-20c2ba0e4ce2','ea97fb86-481b-41ab-a4ef-12226631cc7e'],
 ['0535ce0e-1687-4015-b6d2-ffb986befdd3','ea97fb86-481b-41ab-a4ef-12226631cc7e'],
 ['c98787ef-1c30-4358-af78-08a02e5208b1','8b17af08-7f63-4d1e-a984-ae855f03132a'],
 ['1b1b0156-4073-4eaf-80e1-4eb009752ae6','cecb4b13-9217-4644-a31c-daaeac68c8d1'],
 ['4e68b734-18df-4ccb-8408-5804cbe68c49','7a6813ee-efd9-4e21-b54d-138ac749b04f'],
 ['12f8c177-ba2f-442f-9ff9-51f54a9ffbf6','5e634517-8d9b-49f8-94ed-cfd59cf8db56'],
 ['d4c3feed-adda-49aa-a335-afe8a68ce539','1cb83330-6467-4bb7-afba-7ff228d05a18'],
 ['a61d05b3-12fb-41a7-9b32-84213a0c0b4d','1cb83330-6467-4bb7-afba-7ff228d05a18'],
 ['36d5ccc2-6e49-4219-9e67-0147c6c7c3c9','011f5d42-d7aa-4f47-9a7a-83870f07f7d2'],
 ['c5f9a18f-77d2-4276-9d62-03f1008de2c9','011f5d42-d7aa-4f47-9a7a-83870f07f7d2'],
 ['9f80413d-10e4-4afd-bbbe-77a5b2d1d307','0d976890-4bdb-4f3e-873a-7c211951c704'],
 ['89f7fe88-5626-4e56-bf81-c8feb658a461','bbf29675-21d7-40da-9f3f-57c3b0b66430'],
 ['b764ac4b-20cb-4c55-b364-f0a1ece8982e','6c1a485a-d7d2-405e-8da3-293843a2df31'],
 ['7beeea07-e52b-426d-aea9-ffcb83297be6','6c1a485a-d7d2-405e-8da3-293843a2df31'],
 ['c748015b-4290-4b27-ab24-71c3150023bd','64b506e9-9b41-4e42-8d16-b45f678888e9'],
 ['0ba9c303-fec0-4b5c-88f6-0991552af627','8d9a17fd-75c7-4db1-9818-decd7bdc76a2']
]);
export function replacement(path,posts){
 const id=path.slice('/posts/'.length);
 const next=replacements.get(id);
 return next&&!posts.some(p=>p.id===id)&&posts.some(p=>p.id===next)?'/posts/'+next:null;
}
