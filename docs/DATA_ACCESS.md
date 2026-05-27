# Truy cập dữ liệu (đối chiếu Java MyBatis)

## Không có trên Node

- `@Mapper` interface + proxy tự implement
- `mapUnderscoreToCamelCase` toàn cục
- `resultType` bind class tự động

`mybatis-mapper` (npm) **chỉ sinh SQL** từ XML.

## Cấu trúc module (mẫu: Brand)

```
database/mapper/brand/BrandMapper.xml   # SQL, cột snake_case
src/persistence/brand/
  brand.repository.ts                   # “Mapper impl” — gọi selectOne/selectList
  brand-row.mapper.ts                   # DbRow → BrandEntity (resultMap)
src/dto/brand/
  request/                              # HTTP body (CreateBrandRequest, …)
  param/                                # Bind #{...} cho INSERT/UPDATE
  response/                             # JSON data (BrandResponse)
src/types/entities                      # Domain entity
src/service/brand.service.ts            # Nghiệp vụ: Request → Param → Repository → Response
```

## Luồng create

1. `CreateBrandRequest` — validate body API  
2. Service: slug, `toCreateBrandParam(...)`  
3. `brandRepository.createBrand(param)` → XML `createBrand`  
4. `toBrandEntity(row)` từ RETURNING  
5. `toBrandResponse(entity)` trả client  

## Module khác

Copy cùng layout: `persistence/<domain>/`, `dto/<domain>/request|param|response`, XML snake_case, map tường minh trong `*-row.mapper.ts`.
